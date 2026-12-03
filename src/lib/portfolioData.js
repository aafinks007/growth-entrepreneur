import { db } from './db';

// The Projects page and every category page share these two small requests.
// They are cached (memory + last visit), so moving between pages needs no new network wait.
export const categoriesQuery = () =>
  db.from('project_categories').select('*').eq('is_visible', true).order('order_index', { ascending: true }).order('id');

export const projectsQuery = () =>
  db.from('projects').select('*').eq('is_visible', true).order('order_index', { ascending: true }).order('created_at', { ascending: false });

// Started in the background once the first page has loaded, so Projects opens instantly
export const prefetchPortfolio = () => {
  categoriesQuery().then(() => {});
  projectsQuery().then(() => {});
};

// Card entrance delay: a short stagger for the first few cards only (long lists no longer trickle in)
export const cardDelay = (index) => Math.min(index, 4) * 0.06;
