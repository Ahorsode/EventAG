/**
 * Universal Footer Component for Prestige Events
 * Include this script at the bottom of any page to add the footer automatically
 */

(function () {
    // Only add footer once DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', insertFooter);
    } else {
        insertFooter();
    }

    function insertFooter() {
        // Don't add if footer already exists
        if (document.querySelector('.prestige-footer')) return;

        const footer = document.createElement('footer');
        footer.className = 'prestige-footer';
        footer.innerHTML = `
            <div class="footer-content">
                <div class="footer-brand">
                    <h3 class="footer-logo">PRESTIGE EVENTS</h3>
                    <p class="footer-tagline">Luxury Event Management in Ghana</p>
                </div>
                <div class="footer-links">
                    <div class="footer-section">
                        <h4>Quick Links</h4>
                        <a href="/eventAG/frontend/public/index.html">Home</a>
                        <a href="/eventAG/frontend/public/index.html#events">Events</a>
                        <a href="/eventAG/frontend/public/dashboard.html">Dashboard</a>
                    </div>
                    <div class="footer-section">
                        <h4>Support</h4>
                        <a href="#">Help Center</a>
                        <a href="#">Contact Us</a>
                        <a href="#">FAQs</a>
                    </div>
                    <div class="footer-section">
                        <h4>Legal</h4>
                        <a href="#">Privacy Policy</a>
                        <a href="#">Terms of Service</a>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; ${new Date().getFullYear()} Prestige Events. All rights reserved.</p>
                <div class="footer-social">
                    <a href="#" aria-label="Facebook">📘</a>
                    <a href="#" aria-label="Twitter">🐦</a>
                    <a href="#" aria-label="Instagram">📷</a>
                </div>
            </div>
        `;

        // Add footer styles
        const style = document.createElement('style');
        style.textContent = `
            .prestige-footer {
                background: linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%);
                border-top: 1px solid rgba(212, 175, 55, 0.2);
                padding: 3rem 2rem 1.5rem;
                margin-top: 4rem;
                color: #e5e5e5;
            }
            .footer-content {
                max-width: 1200px;
                margin: 0 auto;
                display: flex;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 2rem;
            }
            .footer-brand {
                flex: 1;
                min-width: 200px;
            }
            .footer-logo {
                font-size: 1.5rem;
                font-weight: 800;
                background: linear-gradient(135deg, #d4af37, #f7e7ce);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
                margin: 0 0 0.5rem 0;
                letter-spacing: 2px;
            }
            .footer-tagline {
                color: #888;
                font-size: 0.9rem;
                margin: 0;
            }
            .footer-links {
                display: flex;
                gap: 3rem;
                flex-wrap: wrap;
            }
            .footer-section h4 {
                color: #d4af37;
                font-size: 0.9rem;
                margin: 0 0 1rem 0;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .footer-section a {
                display: block;
                color: #aaa;
                text-decoration: none;
                margin-bottom: 0.5rem;
                font-size: 0.9rem;
                transition: color 0.3s ease;
            }
            .footer-section a:hover {
                color: #d4af37;
            }
            .footer-bottom {
                max-width: 1200px;
                margin: 2rem auto 0;
                padding-top: 1.5rem;
                border-top: 1px solid rgba(255,255,255,0.1);
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 1rem;
            }
            .footer-bottom p {
                color: #666;
                font-size: 0.85rem;
                margin: 0;
            }
            .footer-social {
                display: flex;
                gap: 1rem;
            }
            .footer-social a {
                font-size: 1.2rem;
                text-decoration: none;
                transition: transform 0.3s ease;
            }
            .footer-social a:hover {
                transform: scale(1.2);
            }
            @media (max-width: 768px) {
                .footer-content {
                    flex-direction: column;
                    text-align: center;
                }
                .footer-links {
                    justify-content: center;
                }
                .footer-bottom {
                    flex-direction: column;
                    text-align: center;
                }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(footer);
    }
})();
