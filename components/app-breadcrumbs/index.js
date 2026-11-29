const template = document.createElement('template');
template.innerHTML = /*html*/`
  <style>
    nav {
      font-family: system-ui, sans-serif;
      font-size: 0.9rem;
    }
    ol {
      display: flex;
      flex-wrap: wrap;
      list-style: none;
      margin: 0;
      padding: 0;
      align-items: center;
    }
    li {
      display: flex;
      align-items: center;
      color: #64748b;
    }
    li:not(:last-child)::after {
      content: "/";
      margin: 0 0.5rem;
      color: #94a3b8;
    }
    a {
      color: #2563eb;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    span.active {
      color: #0f172a;
      font-weight: 600;
    }
  </style>
  <nav aria-label="Breadcrumb">
    <ol id="breadcrumb-list"></ol>
  </nav>
`;

class AppBreadcrumbs extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.appendChild(template.content.cloneNode(true));
    this._items = [];
  }

  set items(data) {
    this._items = Array.isArray(data) ? data : [];
    this.render();
  }

  get items() {
    return this._items;
  }

  static get observedAttributes() {
    return ['items'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'items' && oldValue !== newValue) {
      try {
        this._items = JSON.parse(newValue);
        this.render();
      } catch (e) {
        console.error('Invalid JSON for breadcrumb items', e);
      }
    }
  }

  render() {
    const list = this.shadowRoot.querySelector('#breadcrumb-list');
    list.innerHTML = '';

    this._items.forEach((item, index) => {
      const li = document.createElement('li');
      const isLast = index === this._items.length - 1;

      if (isLast || !item.url) {
        const span = document.createElement('span');
        span.textContent = item.label;
        if (isLast) span.classList.add('active');
        li.appendChild(span);
      } else {
        const a = document.createElement('a');
        a.href = item.url;
        a.textContent = item.label;
        li.appendChild(a);
      }

      list.appendChild(li);
    });
  }
}

customElements.define('app-breadcrumbs', AppBreadcrumbs);