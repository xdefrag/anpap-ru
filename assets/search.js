{{ $searchDataFile := printf "%s.search-data.json" .Language.Name }}
{{ $searchData := resources.Get "search-data.json" | resources.ExecuteAsTemplate $searchDataFile . | resources.Minify | resources.Fingerprint }}
{{ $searchConfig := i18n "bookSearchConfig" | default "{}" }}

(function () {
  const searchDataURL = '{{ partial "docs/links/resource-precache" $searchData }}';
  const searchEngineURL = '{{ "minisearch.min.js" | relURL }}';

  const indexConfig = Object.assign({
    fields: ['title', 'content'],
    storeFields: ['title', 'content', 'href'],
    searchOptions: {
      boost: { title: 2 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'AND'
    }
  }, {{ $searchConfig }});

  const input = document.querySelector('#book-search-input');
  const results = document.querySelector('#book-search-results');
  const spinner = document.querySelector('.book-search-spinner');

  if (!input || !results) return;

  let debounce;
  let loading = false;
  let failed = false;

  input.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(search, 200);
  });

  document.addEventListener('keydown', focusOnKeyDown);
  init();

  function focusOnKeyDown(event) {
    if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      input.focus();
      return;
    }
    if (input === document.activeElement) return;
    if (event.target.value !== undefined) return;
    if (event.key === '/') {
      event.preventDefault();
      input.focus();
    }
  }

  function init() {
    if (window.bookSearchIndex || loading || failed) return;
    loading = true;
    input.required = true;
    if (spinner) spinner.classList.remove('hidden');

    const engine = window.MiniSearch
      ? Promise.resolve()
      : import(searchEngineURL);

    Promise.all([
      engine,
      fetch(searchDataURL).then(function (response) {
        if (!response.ok) throw new Error('search data: ' + response.status);
        return response.json();
      })
    ]).then(function (values) {
      const Engine = window.MiniSearch;
      if (!Engine) throw new Error('MiniSearch is not available');
      window.bookSearchIndex = new Engine(indexConfig);
      return window.bookSearchIndex.addAllAsync(values[1]);
    }).then(function () {
      loading = false;
      input.required = false;
      if (spinner) spinner.classList.add('hidden');
      search();
    }).catch(function (error) {
      loading = false;
      failed = true;
      input.required = false;
      if (spinner) spinner.classList.add('hidden');
      console.error('Search failed:', error);
      results.replaceChildren(status('Поиск недоступен'));
    });
  }

  function search() {
    if (!window.bookSearchIndex) {
      if (input.value && !loading && !failed) init();
      return;
    }

    results.replaceChildren();
    if (!input.value.trim()) return;

    const hits = window.bookSearchIndex.search(input.value).slice(0, 8);
    if (!hits.length) {
      results.appendChild(status('Ничего не найдено'));
      return;
    }

    hits.forEach(function (page) {
      const li = element('<li><a href><span></span></a><small></small></li>');
      const anchor = li.querySelector('a');
      const title = li.querySelector('a > span');
      const content = li.querySelector('small');

      anchor.href = page.href;
      title.append(...highlight(page.title, match(page, 'title')));
      content.append(...highlight(page.content, match(page, 'content'), 16, 32));
      results.appendChild(li);
    });
  }

  function status(text) {
    const li = document.createElement('li');
    li.className = 'book-search-status';
    li.textContent = text;
    return li;
  }

  function match(hit, field) {
    return hit.terms.find(function (term) {
      return hit.match[term] && hit.match[term].includes(field);
    });
  }

  function highlight(text, term, before, after) {
    before = before || 0;
    after = after || text.length;
    const start = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (start < 0) return [text.slice(0, after)];
    const end = start + term.length;
    const mark = element('<mark></mark>');
    mark.textContent = text.slice(start, end);
    return [
      text.slice(Math.max(0, start - before), start),
      mark,
      text.slice(end, end + after)
    ];
  }

  function element(content) {
    const div = document.createElement('div');
    div.innerHTML = content;
    return div.firstChild;
  }
})();
