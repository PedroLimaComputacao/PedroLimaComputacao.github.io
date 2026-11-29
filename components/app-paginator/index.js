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
      gap: 0.5rem;
    }
    li {
      display: flex;
      align-items: center;
      color: #64748b;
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
  <nav aria-label="Paginator">
    <ol id="page-list"></ol>
  </nav>
`;

class AppPaginator extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.appendChild(template.content.cloneNode(true));
    this.pageCount = 1;
    this.currentPage = window.location.search ? Number(new URLSearchParams(window.location.search).get('page')) || 1 : 1;
  }

  set pageCount(data) {
    this._pageCount = Number(data) || 1;
    this.render();
  }

  get pageCount() {
    return this._pageCount;
  }

  set currentPage(data) {
    this._currentPage = Number(data) || 1;
    this.render();
  }

  get currentPage() {
    return this._currentPage;
  }

  static get observedAttributes() {
    const observedAttributes = ['page-count', 'current-page'];
    return observedAttributes;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    let rerender = true;
    if (name === 'page-count' && oldValue !== newValue) {
      this.pageCount = newValue;
    } else if (name === 'current-page' && oldValue !== newValue) {
      this.currentPage = newValue;
    } else {
      rerender = false;
    }
    if (rerender) this.render();
  }

  render() {
    const list = this.shadowRoot.querySelector('#page-list');
    list.innerHTML = '';

    // Helper to generate an array of numbers in a range [start, end]
    const range = (start, end) =>
      Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);

    const createPagination = (currentPage, pageCount) => {
      const pageUrl = (page) => {
        if (page < 1 || page > pageCount) return null;
        return (page === currentPage ? null : `?page=${page}`);
      };

      // Determine the numeric page window (up to 7 pages centered around currentPage)
      const startPage = Math.max(1, currentPage - 3);
      const endPage = Math.min(pageCount, currentPage + 3);

      // First & Previous controls
      const navigationStart = [
        { label: '<< Primeira', title: 'Primeira página', url: pageUrl(1) },
        { label: '< Anterior', title: 'Página anterior', url: pageUrl(currentPage - 1) },
      ];

      // Numeric page controls
      const pageNumbers = range(startPage, endPage).map((i) => ({
        label: i,
        title: `Página ${i}`,
        url: pageUrl(i),
        active: i === currentPage,
      }));

      // Next & Last controls
      const navigationEnd = [
        { label: 'Próxima >', title: 'Próxima página', url: pageUrl(currentPage + 1) },
        { label: 'Última >>', title: 'Última página', url: pageUrl(pageCount) },
      ];

      return [...navigationStart, ...pageNumbers, ...navigationEnd];
    };

    // Usage inside class method:
    const items = createPagination(this._currentPage, this._pageCount);

    items.forEach((item) => {
      const li = document.createElement('li');

      if (!item.url) {
        const span = document.createElement('span');
        span.textContent = item.label;
        span.title = item.title;
        if (item.active) span.classList.add('active');
        li.appendChild(span);
      } else {
        const a = document.createElement('a');
        a.href = item.url;
        a.textContent = item.label;
        a.title = item.title;
        li.appendChild(a);
      }

      list.appendChild(li);
    });
  }
}

customElements.define('app-paginator', AppPaginator);