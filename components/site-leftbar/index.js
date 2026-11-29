// @ts-check

/**
 * @import {Sessao} from "/js/storage/session-service.js";
 */

import sessionService from "/js/storage/session-service.js";
import GruposRepository from "/js/storage/entities/grupos-repository.js";
import PendingItemsService from "/js/storage/pending-items-service.js";
import util from "/js/util.js";

const templateResponse = await fetch(new URL("./index.html", import.meta.url));
if (!templateResponse.ok) {
  throw new Error(`Failed to load site-leftbar template: ${templateResponse.status}`);
}

const template = document.createElement('template');
template.innerHTML = await templateResponse.text();

const groupRepository = new GruposRepository();

/**
 * 
 * @param {ShadowRoot} container 
 * @returns 
 */
function setActiveNavLink(container) {
  if (!container) return;

  /**
   * Helper to normalize pathnames (strips index.html and trailing slashes)
   * @param {string} pathname 
   * @returns 
   */
  const normalizePath = (pathname) => {
    return pathname
      .replace(/(?:^|\/)index\.html$/i, '') // Remove index.html
      .replace(/\/+$/, '')                  // Remove trailing slashes
      || '/';                               // Fallback to root path
  };

  const currentPath = normalizePath(window.location.pathname);

  container.querySelectorAll('nav a').forEach(link => {
    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) {
      link.removeAttribute('aria-current');
      return;
    }

    try {
      // Resolve link relative to current URL (handles relative/absolute paths)
      const linkUrl = new URL(rawHref, window.location.href);

      // Only match links pointing to the same domain/origin
      if (linkUrl.origin !== window.location.origin) {
        link.removeAttribute('aria-current');
        return;
      }

      const linkPath = normalizePath(linkUrl.pathname);

      // Match exact path OR check if current route is a sub-path of non-root links
      const isExactMatch = currentPath === linkPath;
      const isSubPathMatch = linkPath !== '/' && currentPath.startsWith(linkPath + '/');

      if (isExactMatch || isSubPathMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    } catch {
      link.removeAttribute('aria-current');
    }
  });
}

class SiteLeftbar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    const shadowRoot = util.assertNonNull(this.shadowRoot);
    for (const href of [
      "/fonts/fontawesome/css/all.css",
      "/css/global.css",
      new URL("./style.css", import.meta.url).href
    ]) {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = href;
      shadowRoot.appendChild(stylesheet);
    }
    shadowRoot.appendChild(template.content.cloneNode(true));
    this._openTray = false;
    this._groupButton = /**@type {HTMLElement} */ (shadowRoot.querySelector('#popup-button'));
    this._bottomMenu = /**@type {HTMLElement} */ (shadowRoot.querySelector('.bottom-menu'));
    const toggleTrayButton = shadowRoot.querySelector('.toggletray');
    if (toggleTrayButton instanceof HTMLElement)
      toggleTrayButton.onclick = () => this.toggleTray();
    this._groupButton?.addEventListener('click', () => {
      this.setGroupMenuOpen(Boolean(this._bottomMenu.hidden));
    });
    this._bottomMenu?.addEventListener('click', (event) => {
      const element = /**@type {HTMLElement} */ (event.target);
      const clickedItem = element.closest?.('a, button');
      if (!clickedItem) return;

      if (clickedItem.matches('#logout-link')) {
        event.preventDefault();
        sessionService.encerrarSessao();
        window.location.href = '/auth/login';
        return;
      }

      this.setGroupMenuOpen(false);
    });
    shadowRoot.addEventListener('keydown', (event) => {
      const kbEvent = /** @type {KeyboardEvent} */ (event);
      if (kbEvent.key === 'Escape' && !this._bottomMenu?.hidden) {
        this.setGroupMenuOpen(false);
        this._groupButton.focus();
      }
    });
    /** @param {MouseEvent} event */
    this._handleOutsidePointerDown = (event) => {
      if (!event.composedPath().includes(this)) this.setGroupMenuOpen(false);
    };
  }

  /** @param {boolean} open */
  setGroupMenuOpen(open) {
    this._bottomMenu.hidden = !open;
    this._groupButton.setAttribute('aria-expanded', String(open));
  }

  set openTray(data) {
    this._openTray = !!data;
    this.updateTray();
  }

  get openTray() {
    return this._openTray;
  }

  static get observedAttributes() {
    return ['opentray'];
  }

  /**
   * @param {string} name 
   * @param {string} oldValue 
   * @param {string} newValue 
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'opentray' && oldValue !== newValue) {
      this._openTray = !!newValue;
      this.updateTray();
    }
  }

  toggleTray() {
    this._openTray = !this._openTray;
    this.updateTray();
    return this._openTray;
  }

  updateTray() {
    const leftBar = util.assertNonNull(this.shadowRoot).querySelector('.leftbar');
    if (leftBar) {
      leftBar.classList.toggle('opentray', !!this._openTray);
      leftBar.classList.toggle('closetray', !this._openTray);
    }
  }

  connectedCallback() {
    const shadowRoot = util.assertNonNull(this.shadowRoot);
    setActiveNavLink(shadowRoot);
    document.addEventListener('pointerdown', this._handleOutsidePointerDown);
    if (this._sessaoCallback) {
      sessionService.desinscrever(this._sessaoCallback);
    }
    /** @param {Sessao|null} session */
    this._sessaoCallback = (session) => {
      if (!session) return;
      let groupName = "";
      if (session.grupoId) {
        const grupo = groupRepository.buscarPorId(session.grupoId);
        if (grupo) {
          groupName = grupo.nome;
        }
      }

      shadowRoot.querySelectorAll(".group-name").forEach((el) => {
        el.textContent = groupName;
      });
      shadowRoot.querySelectorAll(".username").forEach((el) => {
        el.textContent = `${session.nome} ${session.sobrenome}`;
      });

      const pendenciasService = new PendingItemsService(session);
      if (pendenciasService) {
        const pendenciasCount = shadowRoot.getElementById("pendencias-count");
        if (pendenciasCount) {
          pendenciasCount.textContent = pendenciasService.countPendencias().toString();
        }
      }
    }
    sessionService.inscrever(this._sessaoCallback);
  }

  disconnectedCallback() {
    document.removeEventListener('pointerdown', this._handleOutsidePointerDown);
    if (this._sessaoCallback)
      sessionService.desinscrever(this._sessaoCallback);
  }
}

customElements.define('site-leftbar', SiteLeftbar);