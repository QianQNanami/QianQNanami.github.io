const sections = ['home', 'awards', 'experience', 'publications'];
const email = 'liubainian@sjtu.edu.cn';
async function readContent(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Unable to load ${path}: ${response.status}`);
    return response.text();
}
const menu = document.querySelector('.menu-toggle');
const links = document.querySelector('#nav-links');
function closeMenu() { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
menu.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
});
links.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeMenu(); menu.focus(); } });
marked.use({ mangle: false, headerIds: false });
async function loadSection(name) {
    const target = document.getElementById(`${name}-md`);
    const section = document.getElementById(name);
    const navLink = links.querySelector(`[href="#${name}"]`);
    target.setAttribute('aria-busy', 'true');
    try {
        const markdown = await readContent(`contents/${name}.md`);
        target.innerHTML = marked.parse(markdown);
        // A table containing only headings is an unpublished section.
        const empty = !target.textContent.trim() || (target.querySelector('table') && !target.querySelector('tbody tr') && target.children.length === 1);
        section.hidden = Boolean(empty);
        if (navLink) navLink.hidden = Boolean(empty);
        // Replace the decorative GitHub badge with the dedicated hero link.
        target.querySelectorAll('a img[src*="shields.io"]').forEach(img => img.closest('p')?.remove());
        if (name === 'home') {
            target.querySelectorAll('p').forEach(p => {
                if (p.textContent.trim() === email) {
                    const link = document.createElement('a'); link.href = `mailto:${email}`; link.textContent = email; p.replaceChildren(link);
                }
            });
        }
    } catch (error) {
        section.hidden = false;
        if (navLink) navLink.hidden = false;
        target.replaceChildren();
        const message = document.createElement('p'); message.className = 'load-error'; message.textContent = 'Content could not be loaded.';
        const retry = document.createElement('button'); retry.textContent = 'Try again'; retry.addEventListener('click', () => loadSection(name));
        message.append(retry); target.append(message);
        console.error(error);
    } finally { target.setAttribute('aria-busy', 'false'); }
}
readContent('contents/config.yml').then(text => {
    const config = jsyaml.load(text);
    ['title', 'page-top-title', 'top-section-bg-text', 'copyright-text'].forEach(key => {
        if (config[key]) document.getElementById(key).innerHTML = config[key];
    });
}).catch(console.error);
Promise.all(sections.map(loadSection)).then(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    links.querySelectorAll('a[href^="#"]').forEach(a => {
                        const active = a.hash === `#${entry.target.id}`;
                        a.classList.toggle('active', active);
                        if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
                    });
                }
            });
        }, { rootMargin: '-15% 0px -55% 0px' });
        sections.forEach(name => { const section = document.getElementById(name); if (!section.hidden) observer.observe(section); });
    }
});
document.getElementById('copy-email').addEventListener('click', async () => {
    const status = document.getElementById('copy-status');
    try { await navigator.clipboard.writeText(email); status.textContent = 'Email address copied.'; }
    catch { status.textContent = `Please copy manually: ${email}`; }
});

// Publication Markdown is loaded asynchronously, so delegate copy events.
document.addEventListener('click', async (event) => {
    const button = event.target.closest('button.bibtex-copy');
    if (!button || button.disabled) return;
    const citation = button.dataset.bibtex?.trim();
    if (!citation) return;

    const label = button.textContent;
    button.disabled = true;
    try {
        await navigator.clipboard.writeText(citation);
        button.dataset.copyState = 'copied';
        button.textContent = 'Copied!';
    } catch (error) {
        console.error('Could not copy BibTeX:', error);
        button.dataset.copyState = 'error';
        button.textContent = 'Copy failed';
    }
    setTimeout(() => {
        button.textContent = label;
        delete button.dataset.copyState;
        button.disabled = false;
    }, 1500);
});
