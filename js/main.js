import { initContact } from './contact.js';
import { initVectorMotion } from './vector-motion.js';
import { initSignalField } from './signal-field.js';

const header = document.querySelector('.site-header');
const darkOpen = document.querySelector('.dark-open');
const updateHeader = () => {
  if (!header) return;
  header.classList.toggle('has-scrolled', window.scrollY > 20);
  // Keep the header ink while the dark opening is still beneath it.
  if (darkOpen) header.classList.toggle('is-dark', darkOpen.getBoundingClientRect().bottom > header.offsetHeight);
};
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();
if (document.querySelector('#connect-form')) initContact();
initVectorMotion();
initSignalField();

// Play-once scenes (signal feed, product scene, thread): arm the hidden start state,
// then play when the element is far enough into view. data-play holds the threshold.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('[data-play]').forEach(el => {
    el.classList.add('will-play');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.classList.add('is-playing');
      observer.disconnect();
    }, { threshold: Number(el.dataset.play) || 0.4 });
    observer.observe(el);
  });
}
