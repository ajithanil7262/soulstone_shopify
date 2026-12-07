class SoulstoneFaq extends HTMLElement {
  connectedCallback() {
    if (this.listeners) return;
    this.listeners = new AbortController();
    const options = { signal: this.listeners.signal };
    const mobile = matchMedia('(max-width: 680px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Map();

    // Keep native details and summary semantics, including Enter and Space activation.
    this.addEventListener('click', event => {
      const summary = event.target.closest('.qa > summary');
      if (!summary || !this.contains(summary)) return;
      const item = summary.parentElement;
      const running = animations.get(item);
      if (!item.animate || reducedMotion.matches) return;
      event.preventDefault();
      const opening = running ? !running.opening : !item.open;
      const start = item.getBoundingClientRect().height;
      if (running) running.animation.cancel();
      item.open = true;
      const destination = opening ? item.offsetHeight : summary.getBoundingClientRect().height
        + parseFloat(getComputedStyle(item).borderTopWidth || 0)
        + parseFloat(getComputedStyle(item).borderBottomWidth || 0);
      item.classList.add('qa-moving');
      const animation = item.animate(
        [{ height: start + 'px' }, { height: destination + 'px' }],
        { duration: 260, easing: 'cubic-bezier(.22,.68,.2,1)' }
      );
      animations.set(item, { opening, animation });
      animation.onfinish = () => {
        item.open = opening;
        item.classList.remove('qa-moving');
        animations.delete(item);
      };
    }, options);

    const finish = (item, open) => {
      const running = animations.get(item);
      if (running) running.animation.cancel();
      animations.delete(item);
      item.classList.remove('qa-moving');
      item.open = open;
    };

    this.resetGroups = [...this.querySelectorAll('.faq-group')].map(group => {
      const grid = group.querySelector('.qa-grid');
      const extra = group.querySelector('.more-qa');
      const overflow = extra.querySelector('.qa-grid');
      const extraQuestions = [...overflow.children];
      const questions = [...grid.children, ...extraQuestions];
      const pageSize = 5;
      const total = Math.ceil(questions.length / pageSize);
      let page = 0;
      const pager = document.createElement('nav');
      pager.className = 'faq-pages';
      pager.setAttribute('aria-label', group.querySelector('h3').textContent + ' FAQ pages');
      pager.innerHTML = '<button type="button" data-back>Previous</button><span aria-live="polite" aria-atomic="true"></span><button type="button" data-forward>Next</button>';
      group.append(pager);
      const back = pager.querySelector('[data-back]');
      const forward = pager.querySelector('[data-forward]');
      const status = pager.querySelector('span');

      function render() {
        questions.forEach((question, index) => {
          question.hidden = Math.floor(index / pageSize) !== page;
          if (question.hidden) finish(question, false);
        });
        back.disabled = page === 0;
        forward.disabled = page + 1 === total;
        status.textContent = 'Page ' + (page + 1) + ' of ' + total;
      }
      function change(step) {
        page = Math.max(0, Math.min(total - 1, page + step));
        render();
        if (step > 0 && forward.disabled) back.focus({ preventScroll: true });
        if (step < 0 && back.disabled) forward.focus({ preventScroll: true });
        if (group.getBoundingClientRect().top < 0) group.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
      back.addEventListener('click', () => change(-1), options);
      forward.addEventListener('click', () => change(1), options);
      function restore() {
        overflow.append(...extraQuestions);
        extra.hidden = false;
        pager.hidden = true;
        questions.forEach(question => { question.hidden = false; finish(question, false); });
      }
      let lastMobile;
      function resize() {
        if (lastMobile === mobile.matches) return;
        lastMobile = mobile.matches;
        if (mobile.matches) {
          grid.append(...extraQuestions);
          extra.hidden = true;
          pager.hidden = total <= 1;
          render();
        } else restore();
      }
      mobile.addEventListener('change', resize, options);
      window.addEventListener('resize', resize, options);
      resize();
      return () => { restore(); pager.remove(); };
    });
  }
  disconnectedCallback() {
    this.listeners?.abort();
    this.listeners = null;
    this.resetGroups?.forEach(reset => reset());
  }
}
if (!customElements.get('soulstone-faq')) customElements.define('soulstone-faq', SoulstoneFaq);
