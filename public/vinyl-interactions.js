/* ==========================================
   vinyl-interactions.js
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {

    // ── Custom Cursor ──────────────────────────
    const cursor     = document.createElement('div');
    const cursorRing = document.createElement('div');
    cursor.className     = 'cursor';
    cursorRing.className = 'cursor-ring';
    document.body.append(cursor, cursorRing);

    let mouseX = 0, mouseY = 0;
    let ringX  = 0, ringY  = 0;
    let started = false;

    cursor.style.opacity = '0';
    cursorRing.style.opacity = '0';

    document.addEventListener('mousemove', e => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        if (!started) {
            ringX = mouseX;
            ringY = mouseY;
            started = true;
            cursor.style.opacity = '1';
            cursorRing.style.opacity = '1';
        }

        cursor.style.transform = `translate(${mouseX - 4}px, ${mouseY - 4}px)`;
    });

    (function animateRing() {
        ringX += (mouseX - ringX) * 0.14;
        ringY += (mouseY - ringY) * 0.14;
        cursorRing.style.transform = `translate(${ringX - 16}px, ${ringY - 16}px)`;
        requestAnimationFrame(animateRing);
    })();

    document.querySelectorAll('a, button, .vinyl-card, input, select').forEach(el => {
        el.addEventListener('mouseenter', () => cursorRing.classList.add('hovered'));
        el.addEventListener('mouseleave', () => cursorRing.classList.remove('hovered'));
    });

    document.addEventListener('mouseleave', () => {
        cursor.style.opacity = '0';
        cursorRing.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
        if (started) {
            cursor.style.opacity = '1';
            cursorRing.style.opacity = '1';
        }
    });


    // ── Navbar Scroll ─────────────────────────
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }


    // ── Scroll Reveal ─────────────────────────
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        revealEls.forEach(el => observer.observe(el));
    }


    // ── Add to Cart feedback ──────────────────
    document.querySelectorAll('.add-cart-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const inner = this.querySelector('span') || this;
            const original = inner.textContent;
            inner.textContent = '✓ Added';
            this.disabled = true;
            this.style.borderColor = '#22c55e';
            this.style.color = '#22c55e';
            setTimeout(() => {
                inner.textContent = original;
                this.disabled = false;
                this.style.borderColor = '';
                this.style.color = '';
            }, 1800);
        });
    });


    // ── Cards fade-in via CSS animation (no JS transform glitch) ──
    // We use CSS @keyframes instead of JS inline styles
    // Just add the class that triggers the animation
    document.querySelectorAll('.vinyl-card').forEach((card, i) => {
        card.style.animationDelay = `${i * 0.08}s`;
        card.classList.add('card-enter');
    });

});