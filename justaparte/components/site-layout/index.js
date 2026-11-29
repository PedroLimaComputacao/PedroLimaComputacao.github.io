import sessionService from "../../js/storage/session-service.js";
import "../app-breadcrumbs/index.js";
import "../site-leftbar/index.js";

const PATH = import.meta.url.replace(/\\/g, '/').replace(/\/[^/]*$/, '/');

const template = document.createElement('template');
template.innerHTML = /*html*/`
  <!-- Font Awesome injection in the component -->
  <link rel="stylesheet" href="/fonts/fontawesome/css/all.css">
  <link rel="stylesheet" href="/css/global.css">
  <style>
    .layout {
      display: grid;
      grid-template-areas: "leftbar main";
      grid-template-columns: 13rem 1fr;
      grid-template-rows: minmax(0, 1fr);
      height: 100vh;
      margin: 0;
      padding: 0;
      overflow: hidden;
    }

    .leftbar {
      color: #ffffff;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      align-content: stretch;
    }

    .main-content {
      padding: 0 0 1rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      min-height: 0;
      overflow: hidden auto;
      position: relative;
      scroll-timeline: --main-timeline;
      grid-area: 'main';
    }

    .main-container {
      padding: 0 2rem;
    }

    header {
      display: block;
      position: sticky;
      top: 0;
      padding: 1rem 2rem 0;
      height: var(--header-height);
      margin-bottom: 2rem;
    }

    header::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background-color: var(--color-primary-100);
      animation: header-background-animation linear;
      animation-timeline: --main-timeline;
      animation-range: 0 calc(2 * var(--header-height));
      animation-fill-mode: both;
      display: block;
      height: var(--header-height);
      opacity: 0;
    }

    .header-left {
      display: flex;
      gap: 1rem;
    }

    header h1 {
      white-space: nowrap;
      overflow: show;
      animation: title-animation linear;
      animation-timeline: --main-timeline;
      animation-range: 0 calc(2 * var(--header-height));
      animation-fill-mode: both;
      width: fit-content;
      margin: 0;
      font-size: 32px;
      transform: translateX(0);
    }

    header .title-container {
      animation: title-container-animation linear;
      animation-timeline: --main-timeline;
      animation-range: 0 calc(2 * var(--header-height));
      animation-fill-mode: both;
      translate: 0 1rem;
    }

    .toggletray {
      display: none;
    }

    @media (max-width: 767px) {
      .layout {
        grid-template-columns: 0 1fr;
      }

      .toggletray {
        display: block;
      }

      header::before {
        animation: none;
        opacity: 1;
      }
    }

    @layer animations {
      @keyframes header-background-animation {
        0% {
          opacity: 0;
        }

        100% {
          opacity: 1;
        }
      }

      @keyframes title-animation {
        0% {
          font-size: 32px;
          transform: translateX(0);
        }

        100% {
          font-size: 18px;
          transform: translateX(-100%);
        }
      }

      @keyframes title-container-animation {
        0% {
          translate: 0 1rem;
        }

        100% {
          translate: 100% -100%;
        }
      }
    }
  </style>

  <div class="layout">
    <site-leftbar></site-leftbar>
    <div class="main-content">
      <header>
        <div class="header-left">
          <button class="toggletray small"><i class="fa fa-bars"></i></button>
          <app-breadcrumbs id="breadcrumbs"></app-breadcrumbs>
        </div>
        <div class="title-container">
          <h1 id="page-title"></h1>
        </div>
      </header>
      <div class="main-container">
        <main>
          <slot name="main"></slot>
        </main>
      </div>
    </div>
  </div>
`;

function validateSession() {
  const sessao = sessionService.obterSessao();
  if (!sessao) {
    window.location.href = '/auth/login';
  } else if (!sessao.grupoId) {
    window.location.href = '/auth/group-select';
  }
}

export class SiteLayout extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.appendChild(template.content.cloneNode(true));
    this._breadcrumbs = [];
    this._title = '';
  }

  connectedCallback() {
    window.addEventListener('pageshow', validateSession);
    window.addEventListener('popstate', validateSession);
    document.addEventListener('visibilitychange', validateSession);
    validateSession();
  }

  disconnectedCallback() {
    window.removeEventListener('pageshow', validateSession);
    window.removeEventListener('popstate', validateSession);
    document.removeEventListener('visibilitychange', validateSession);
  }

  set breadcrumbs(data) {
    this._breadcrumbs = Array.isArray(data) ? data : [];
    debugger;
    this.render();
  }

  get breadcrumbs() {
    return this._breadcrumbs;
  }

  set pagename(data) {
    this._title = data;
    this.render();
  }

  get pagename() {
    return this._title;
  }

  static get observedAttributes() {
    return ['breadcrumbs', 'pagename'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'breadcrumbs' && oldValue !== newValue) {
      try {
        this._breadcrumbs = JSON.parse(newValue);
        this.render();
      } catch (e) {
        console.error('Invalid JSON for breadcrumb items', e);
      }
    } else if (name === 'pagename' && oldValue !== newValue) {
      this._title = newValue;
      this.render();
    }
  }

  render() {
    const breadcrumbsComponent = this.shadowRoot.querySelector('#breadcrumbs');
    if (breadcrumbsComponent)
      breadcrumbsComponent.items = this._breadcrumbs;

    const pageTitle = this.shadowRoot.querySelector('#page-title');
    if (pageTitle)
      pageTitle.textContent = this._title;

    const toggletrayButton = this.shadowRoot.querySelector('.toggletray');
    if (toggletrayButton)
      toggletrayButton.onclick = () => {
        const leftbar = this.shadowRoot.querySelector('site-leftbar');
        leftbar?.toggleTray();
      }
  }
}

customElements.define('site-layout', SiteLayout);