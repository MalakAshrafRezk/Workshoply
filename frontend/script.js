// Workshoply interactions
// 1) FAQ accordion: one answer open at a time.
const accordionItems = [...document.querySelectorAll('.accordion-item')];

function setAccordionState(item, isOpen) {
  item.classList.toggle('active', isOpen);
  const button = item.querySelector('.accordion-header');
  if (button) button.setAttribute('aria-expanded', String(isOpen));
}

accordionItems.forEach((item) => {
  const button = item.querySelector('.accordion-header');
  if (!button) return;
  setAccordionState(item, item.classList.contains('active'));
  button.addEventListener('click', () => {
    const shouldOpen = !item.classList.contains('active');
    accordionItems.forEach((other) => setAccordionState(other, false));
    setAccordionState(item, shouldOpen);
  });
});

// 2) Testimonials carousel: two cards are visible per page on desktop.
const track = document.getElementById('testimonialsTrack');
const prevButton = document.querySelector('[data-slider-prev]');
const nextButton = document.querySelector('[data-slider-next]');
const dotsContainer = document.getElementById('testimonialsDots');

if (track && prevButton && nextButton && dotsContainer) {
  const extraTestimonials = [
    {
      name: 'Maya',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      text: 'The workshop gave me a clear learning path and plenty of time to practice with support from the instructor.'
    },
    {
      name: 'Daniel',
      avatar: 'https://randomuser.me/api/portraits/men/52.jpg',
      text: 'A well-organized session with useful examples. I met people who share the same interests and goals.'
    }
  ];

  extraTestimonials.forEach((person) => {
    const card = document.createElement('article');
    card.className = 'testimonial-card';
    card.innerHTML = `
      <div class="client-header">
        <div class="client-info">
          <img src="${person.avatar}" alt="${person.name}" loading="lazy">
          <div>
            <h4>${person.name}</h4>
            <small>Workshop Participant</small>
            <div class="stars" aria-label="5 out of 5 stars">
              <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
            </div>
          </div>
        </div>
        <span class="google-badge" aria-label="Google review"><i class="fa-brands fa-google"></i></span>
      </div>
      <p>${person.text}</p>`;
    track.appendChild(card);
  });

  const cards = [...track.querySelectorAll('.testimonial-card')];
  const pageSize = () => window.matchMedia('(max-width: 680px)').matches ? 1 : 2;
  let page = 0;

  function renderSlider() {
    const pages = Math.ceil(cards.length / pageSize());
    page = (page + pages) % pages;
    const start = page * pageSize();
    cards.forEach((card, index) => {
      card.hidden = index < start || index >= start + pageSize();
    });
    [...dotsContainer.querySelectorAll('.dot')].forEach((dot, index) => {
      dot.hidden = index >= pages;
      dot.classList.toggle('active', index === page);
      dot.setAttribute('aria-current', String(index === page));
    });
  }

  // The page count is two at desktop and four on narrow screens.
  function buildDots() {
    const pages = Math.ceil(cards.length / pageSize());
    dotsContainer.innerHTML = '';
    for (let i = 0; i < pages; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', `Testimonials page ${i + 1}`);
      dot.addEventListener('click', () => {
        page = i;
        renderSlider();
      });
      dotsContainer.appendChild(dot);
    }
  }

  prevButton.addEventListener('click', () => { page -= 1; renderSlider(); });
  nextButton.addEventListener('click', () => { page += 1; renderSlider(); });
  buildDots();
  renderSlider();
  window.addEventListener('resize', () => {
    const pages = Math.ceil(cards.length / pageSize());
    page = Math.min(page, pages - 1);
    buildDots();
    renderSlider();
  });
}

// 3) Light / dark theme switch (saved in localStorage under "theme", same format as js/common.js).
const themeToggle = document.getElementById('themeToggle');
function paintTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (!themeToggle) return;
  themeToggle.innerHTML = theme === 'dark'
    ? '<i class="fa-regular fa-sun"></i>'
    : '<i class="fa-regular fa-moon"></i>';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}
let savedTheme = 'light';
try { savedTheme = JSON.parse(localStorage.getItem('theme')) === 'dark' ? 'dark' : 'light'; } catch (e) { /* storage unavailable */ }
paintTheme(savedTheme);
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    paintTheme(nextTheme);
    try { localStorage.setItem('theme', JSON.stringify(nextTheme)); } catch (e) { /* storage unavailable */ }
  });
}

// 3b) Navbar auth link: Login -> My Bookings once a user is logged in.
const authLink = document.getElementById('authLink');
try {
  if (authLink && JSON.parse(localStorage.getItem('user'))) {
    authLink.textContent = 'My Bookings';
    authLink.href = 'my-bookings.html';
  }
} catch (e) { /* storage unavailable */ }


// 4) Featured workshops showcase: loaded from the API (GET /api/workshops). Side previews move between workshops.
const featuredImage = document.getElementById('featuredWorkshopImage');
const featuredName = document.getElementById('featuredWorkshopName');
const locationProgress = document.getElementById('locationProgress');
const locationPrev = document.querySelector('[data-location-prev]');
const locationNext = document.querySelector('[data-location-next]');
const featuredCard = document.querySelector('.main-location-card');

if (featuredImage && featuredName && locationPrev && locationNext && typeof api === 'function') {
  let featuredWorkshops = [];
  let featuredIndex = 0;

  function renderFeaturedWorkshop() {
    const total = featuredWorkshops.length;
    const current = featuredWorkshops[featuredIndex];
    const previous = featuredWorkshops[(featuredIndex - 1 + total) % total];
    const next = featuredWorkshops[(featuredIndex + 1) % total];

    featuredName.textContent = current.title;
    featuredImage.src = current.image;
    featuredImage.alt = current.title;
    locationPrev.style.backgroundImage = `url("${previous.image}")`;
    locationNext.style.backgroundImage = `url("${next.image}")`;

    if (locationProgress) {
      locationProgress.style.left = `${(featuredIndex / total) * 100}%`;
    }
  }

  locationPrev.addEventListener('click', () => {
    if (!featuredWorkshops.length) return;
    featuredIndex = (featuredIndex - 1 + featuredWorkshops.length) % featuredWorkshops.length;
    renderFeaturedWorkshop();
  });
  locationNext.addEventListener('click', () => {
    if (!featuredWorkshops.length) return;
    featuredIndex = (featuredIndex + 1) % featuredWorkshops.length;
    renderFeaturedWorkshop();
  });
  if (featuredCard) {
    featuredCard.style.cursor = 'pointer';
    featuredCard.addEventListener('click', () => {
      if (featuredWorkshops.length) location.href = `workshop-details.html?id=${featuredWorkshops[featuredIndex]._id}`;
    });
  }

  api('/workshops?limit=6')
    .then((list) => {
      if (!list.length) { featuredName.textContent = 'No workshops yet'; return; }
      featuredWorkshops = list;
      renderFeaturedWorkshop();
    })
    .catch((err) => { featuredName.textContent = err.message; });
}
