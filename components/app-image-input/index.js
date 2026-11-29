// @ts-check

import util from "/js/util.js";

const templateResponse = await fetch(new URL("./index.html", import.meta.url));
if (!templateResponse.ok) {
  throw new Error(`Failed to load app-image-input template: ${templateResponse.status}`);
}

const template = document.createElement("template");
template.innerHTML = await templateResponse.text();

const DEFAULT_ACCEPT = "image/*";
const DEFAULT_PLACEHOLDER = "Nenhuma imagem selecionada";
const DEFAULT_ADD_LABEL = "Adicionar imagem";
const DEFAULT_EDIT_LABEL = "Editar";
const DEFAULT_REMOVE_LABEL = "Remover";

/**
 * Checks whether a file matches an HTML `accept` attribute value.
 * @param {File} file
 * @param {string} accept
 * @returns {boolean}
 */
function isFileAccepted(file, accept) {
  const trimmedAccept = accept.trim();
  if (!trimmedAccept || trimmedAccept === "*/*") {
    return !file.type || file.type.startsWith("image/");
  }

  const tokens = trimmedAccept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const fileType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();

  return tokens.some((token) => {
    if (token === "*/*") return true;
    if (token.startsWith(".")) return fileName.endsWith(token);
    if (token.endsWith("/*")) {
      return fileType ? fileType.startsWith(token.slice(0, -1)) : false;
    }
    return fileType === token;
  });
}

class AppImageInput extends HTMLElement {
  static formAssociated = true;

  static get observedAttributes() {
    return [
      "name",
      "accept",
      "required",
      "disabled",
      "src",
      "alt",
      "placeholder",
      "add-label",
      "edit-label",
      "remove-label",
    ];
  }

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.attachShadow({ mode: "open", delegatesFocus: true });

    const shadowRoot = util.assertNonNull(this.shadowRoot);
    for (const href of [
      "/fonts/fontawesome/css/all.css",
      "/css/global.css",
      new URL("./style.css", import.meta.url).href,
    ]) {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = href;
      shadowRoot.appendChild(stylesheet);
    }
    shadowRoot.appendChild(template.content.cloneNode(true));

    this._fileInput = /** @type {HTMLInputElement} */ (
      util.assertNonNull(shadowRoot.querySelector("#file-input"))
    );
    this._previewArea = /** @type {HTMLDivElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".preview-area"))
    );
    this._placeholder = /** @type {HTMLDivElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".placeholder"))
    );
    this._placeholderText = /** @type {HTMLSpanElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".placeholder-text"))
    );
    this._previewImage = /** @type {HTMLImageElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".preview-image"))
    );
    this._fileInfo = /** @type {HTMLDivElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".file-info"))
    );
    this._fileName = /** @type {HTMLSpanElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".file-name"))
    );
    this._errorMessage = /** @type {HTMLDivElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".error-message"))
    );
    this._addButton = /** @type {HTMLButtonElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".btn-add"))
    );
    this._editButton = /** @type {HTMLButtonElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".btn-edit"))
    );
    this._removeButton = /** @type {HTMLButtonElement} */ (
      util.assertNonNull(shadowRoot.querySelector(".btn-remove"))
    );

    /** @type {File | null} */
    this._file = null;
    /** @type {string | null} */
    this._objectUrl = null;
    this._externalSrc = "";
    this._formDisabled = false;

    this._bindEvents();
    this._syncAttributes();
    this._render();
  }

  _bindEvents() {
    this._addButton.addEventListener("click", () => this.openPicker());
    this._editButton.addEventListener("click", () => this.openPicker());
    this._removeButton.addEventListener("click", () => this._handleRemove());

    this._previewArea.addEventListener("click", () => {
      if (!this._hasImage() && !this._isDisabled()) {
        this.openPicker();
      }
    });

    this._previewArea.addEventListener("dragover", (event) => {
      if (this._isDisabled()) return;
      event.preventDefault();
      this._previewArea.classList.add("drag-over");
    });

    this._previewArea.addEventListener("dragleave", () => {
      this._previewArea.classList.remove("drag-over");
    });

    this._previewArea.addEventListener("drop", (event) => {
      this._previewArea.classList.remove("drag-over");
      if (this._isDisabled()) return;
      event.preventDefault();
      const droppedFile = event.dataTransfer?.files?.[0];
      if (droppedFile) {
        this._selectFile(droppedFile, true);
      }
    });

    this._fileInput.addEventListener("change", () => {
      const selectedFile = this._fileInput.files?.[0] ?? null;
      if (!selectedFile) {
        // Restore previous file if the user cancelled the picker while editing
        if (this._file) {
          this._syncInputFiles(this._file);
        }
        return;
      }
      this._selectFile(selectedFile, true);
    });

    this._previewImage.addEventListener("error", () => {
      if (this._file) {
        this._setError("Não foi possível carregar a imagem selecionada.");
        this._clearSelection(false);
      }
    });
  }

  connectedCallback() {
    this._syncAttributes();
    this._render();
  }

  /**
   * @param {string} name
   * @param {string | null} oldValue
   * @param {string | null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === "src") {
      this._externalSrc = newValue ?? "";
      if (this._externalSrc) {
        this._clearFileOnly();
      }
    }

    this._syncAttributes();
    this._render();
  }

  /** @param {boolean} disabled */
  formDisabledCallback(disabled) {
    this._formDisabled = disabled;
    this._render();
  }

  formResetCallback() {
    this._clearFileOnly();
    this._externalSrc = this.getAttribute("src") ?? "";
    this._setError("");
    this._internals.setFormValue(null);
    this._render();
  }

  get form() {
    return this._internals.form;
  }

  get type() {
    return "file";
  }

  get name() {
    return this.getAttribute("name") ?? "";
  }

  /** @param {string} value */
  set name(value) {
    this.setAttribute("name", value);
  }

  get accept() {
    return this.getAttribute("accept") ?? DEFAULT_ACCEPT;
  }

  /** @param {string} value */
  set accept(value) {
    this.setAttribute("accept", value);
  }

  get required() {
    return this.hasAttribute("required");
  }

  /** @param {boolean} value */
  set required(value) {
    this.toggleAttribute("required", Boolean(value));
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }

  /** @param {boolean} value */
  set disabled(value) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  get src() {
    return this._externalSrc;
  }

  /** @param {string | null} value */
  set src(value) {
    if (value == null || value === "") {
      this.removeAttribute("src");
    } else {
      this.setAttribute("src", value);
    }
  }

  get alt() {
    return this.getAttribute("alt") ?? "";
  }

  /** @param {string} value */
  set alt(value) {
    this.setAttribute("alt", value);
  }

  get placeholder() {
    return this.getAttribute("placeholder") ?? DEFAULT_PLACEHOLDER;
  }

  /** @param {string} value */
  set placeholder(value) {
    this.setAttribute("placeholder", value);
  }

  get files() {
    return this._fileInput.files;
  }

  /** @param {FileList | null} fileList */
  set files(fileList) {
    const file = fileList?.[0] ?? null;
    if (!file) {
      this.clear();
      return;
    }
    this._selectFile(file, false);
  }

  get file() {
    return this._file;
  }

  get value() {
    return this._file ? this._file.name : "";
  }

  get validity() {
    return this._internals.validity;
  }

  get validationMessage() {
    return this._internals.validationMessage;
  }

  get willValidate() {
    return this._internals.willValidate;
  }

  checkValidity() {
    return this._internals.checkValidity();
  }

  reportValidity() {
    return this._internals.reportValidity();
  }

  openPicker() {
    if (this._isDisabled()) return;
    this._fileInput.click();
  }

  clear() {
    this._setError("");
    this._clearSelection(false);
  }

  _isDisabled() {
    return this.disabled || this._formDisabled;
  }

  _hasImage() {
    return Boolean(this._file || this._externalSrc);
  }

  _syncAttributes() {
    this._fileInput.accept = this.accept;
    this._placeholderText.textContent = this.placeholder;

    this._setButtonLabel(
      this._addButton,
      this.getAttribute("add-label") ?? DEFAULT_ADD_LABEL
    );
    this._setButtonLabel(
      this._editButton,
      this.getAttribute("edit-label") ?? DEFAULT_EDIT_LABEL
    );
    this._setButtonLabel(
      this._removeButton,
      this.getAttribute("remove-label") ?? DEFAULT_REMOVE_LABEL
    );
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {string} label
   */
  _setButtonLabel(button, label) {
    const span = button.querySelector(".btn-label");
    if (span) {
      span.textContent = label;
    }
  }

  /**
   * @param {File} file
   * @param {boolean} emitEvents
   */
  _selectFile(file, emitEvents) {
    if (!isFileAccepted(file, this.accept)) {
      this._setError("Formato de arquivo inválido. Selecione uma imagem.");
      if (this._file) {
        this._syncInputFiles(this._file);
      } else {
        this._fileInput.value = "";
      }
      return;
    }

    this._setError("");
    this._revokeObjectUrl();
    this._file = file;
    this._externalSrc = "";
    this._objectUrl = URL.createObjectURL(file);
    this._syncInputFiles(file);
    this._internals.setFormValue(file);
    this._render();

    if (emitEvents) {
      this._emitChangeEvents();
    }
  }

  _handleRemove() {
    if (this._isDisabled() || !this._hasImage()) return;
    this._setError("");
    this._clearSelection(true);
  }

  /** @param {boolean} emitEvents */
  _clearSelection(emitEvents) {
    this._clearFileOnly();
    this._externalSrc = "";
    this._internals.setFormValue(null);
    this._render();

    if (emitEvents) {
      this._emitChangeEvents();
    }
  }

  _clearFileOnly() {
    this._revokeObjectUrl();
    this._file = null;
    this._fileInput.value = "";
  }

  _revokeObjectUrl() {
    if (this._objectUrl) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }
  }

  /** @param {File} file */
  _syncInputFiles(file) {
    try {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      this._fileInput.files = dataTransfer.files;
    } catch {
      // Ignore if browser blocks programmatic FileList assignment
    }
  }

  /** @param {string} message */
  _setError(message) {
    this._errorMessage.textContent = message;
    this._errorMessage.hidden = !message;
  }

  _emitChangeEvents() {
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  _updateValidity() {
    if (this.required && !this._isDisabled() && !this._hasImage()) {
      this._internals.setValidity(
        { valueMissing: true },
        "Selecione uma imagem.",
        this._addButton
      );
    } else {
      this._internals.setValidity({});
    }
  }

  _render() {
    const disabled = this._isDisabled();
    const hasImage = this._hasImage();
    const imageSrc = this._objectUrl || this._externalSrc;

    this._fileInput.disabled = disabled;
    this._addButton.disabled = disabled;
    this._editButton.disabled = disabled;
    this._removeButton.disabled = disabled;

    this._previewArea.classList.toggle("is-disabled", disabled);
    this._previewArea.classList.toggle("is-empty", !hasImage);
    this._previewArea.classList.toggle("has-image", hasImage);

    this._placeholder.hidden = hasImage;
    this._previewImage.hidden = !hasImage;

    if (hasImage && imageSrc) {
      if (this._previewImage.getAttribute("src") !== imageSrc) {
        this._previewImage.src = imageSrc;
      }
      this._previewImage.alt =
        this.alt || this._file?.name || "Pré-visualização da imagem";
    } else {
      this._previewImage.removeAttribute("src");
      this._previewImage.alt = "";
    }

    if (this._file) {
      this._fileName.textContent = this._file.name;
      this._fileInfo.hidden = false;
    } else {
      this._fileName.textContent = "";
      this._fileInfo.hidden = true;
    }

    this._addButton.hidden = hasImage;
    this._editButton.hidden = !hasImage;
    this._removeButton.hidden = !hasImage;

    this._updateValidity();
  }
}

customElements.define("app-image-input", AppImageInput);
