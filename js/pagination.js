// TOUR DATA
const allCards = [
    { id: 1, price: 180, duration: 5, title: 'Paris Hill Tour, France', rating: '8K+', image: 'images/p-1.png', category: 'luxury' },
    { id: 2, price: 280, duration: 2, title: 'Lake Garda, Italy', rating: '7K+', image: 'images/p-2.png', category: 'couple' },
    { id: 3, price: 120, duration: 3, title: 'Mount Etna, Italy', rating: '5K+', image: 'images/p-3.png', category: 'adventure' },
    { id: 4, price: 300, duration: 4, title: 'Amalfi Costa, Italy', rating: '8K+', image: 'images/p-4.png', category: 'luxury' },
    { id: 5, price: 240, duration: 5, title: 'French Rivera, France', rating: '3K+', image: 'images/p-5.png', category: 'couple' },
    { id: 6, price: 145, duration: 5, title: 'Lake Geneva, France', rating: '8K+', image: 'images/p-6.png', category: 'family' },
    { id: 7, price: 800, duration: 6, title: 'Amsterdam, Netherlands', rating: '9K+', image: 'images/p-7.png', category: 'adventure' },
    { id: 8, price: 210, duration: 4, title: 'Venice, Italy', rating: '7K+', image: 'images/p-8.png', category: 'couple' },
    { id: 9, price: 260, duration: 3, title: 'Barcelona, Spain', rating: '6K+', image: 'images/p-9.png', category: 'family' },
    { id: 10, price: 170, duration: 5, title: 'Lisbon, Portugal', rating: '5K+', image: 'images/p-10.png', category: 'village' },
    { id: 11, price: 220, duration: 5, title: 'Zurich, Switzerland', rating: '9K+', image: 'images/p-11.png', category: 'luxury' },
    { id: 12, price: 230, duration: 6, title: 'Prague, Czech Republic', rating: '8K+', image: 'images/p-12.png', category: 'adventure' },
    { id: 13, price: 190, duration: 3, title: 'Berlin, Germany', rating: '7K+', image: 'images/p-13.png', category: 'family' },
    { id: 14, price: 85, duration: 0.5, title: 'London Eye Tour, UK', rating: '10K+', image: 'images/p-14.png', category: 'adventure' },
    { id: 15, price: 95, duration: 0.8, title: 'Seine River Cruise', rating: '12K+', image: 'images/p-15.png', category: 'couple' },
    { id: 16, price: 160, duration: 2, title: 'Rome Historical Tour', rating: '9K+', image: 'images/p-16.png', category: 'family' },
    { id: 17, price: 310, duration: 7, title: 'Greek Islands Yacht', rating: '15K+', image: 'images/p-17.png', category: 'luxury' },
    { id: 18, price: 780, duration: 8, title: 'Scottish Highlands', rating: '11K+', image: 'images/p-18.png', category: 'adventure' },
    { id: 19, price: 130, duration: 2, title: 'Countryside Retreat', rating: '6K+', image: 'images/p-19.png', category: 'village' },
    { id: 20, price: 950, duration: 10, title: 'Nordic Explorer', rating: '13K+', image: 'images/p-20.png', category: 'luxury' },
];


const cardsPerPage = 6;
let currentPage = 1;
let filteredCards = [...allCards];

// FILTER STATE
const filterState = {
    searchQuery: '',
    minPrice: 0,
    maxPrice: 1000,
    durations: [],
    categories: []
};

// FILTER FUNCTIONS
function applyFilters() {
    filteredCards = allCards.filter(card => {
        const matchesSearch = card.title.toLowerCase().includes(filterState.searchQuery.toLowerCase());
        const matchesPrice = card.price >= filterState.minPrice && card.price <= filterState.maxPrice;
        
        let matchesDuration = true;
        if (filterState.durations.length > 0) {
            matchesDuration = filterState.durations.some(range => {
                if (range === '0-24') return card.duration < 1;
                if (range === '1-2') return card.duration >= 1 && card.duration <= 2;
                if (range === '3-4') return card.duration >= 3 && card.duration <= 4;
                if (range === '5-6') return card.duration >= 5 && card.duration <= 6;
                if (range === '7plus') return card.duration >= 7;
                return false;
            });
        }
        
        let matchesCategory = true;
        if (filterState.categories.length > 0) {
            matchesCategory = filterState.categories.includes(card.category);
        }
        
        return matchesSearch && matchesPrice && matchesDuration && matchesCategory;
    });
    
    currentPage = 1;
    displayCards();
    updatePagination();
}

// DISPLAY CARDS
function displayCards() {
    const startIndex = (currentPage - 1) * cardsPerPage;
    const endIndex = currentPage * cardsPerPage;
    const cardsToDisplay = filteredCards.slice(startIndex, endIndex);

    const cardContainer = document.querySelector('.tour-grid');
    const resultText = document.querySelector('.left-content h2');
    
    const totalResults = filteredCards.length;
    const showingStart = totalResults > 0 ? startIndex + 1 : 0;
    const showingEnd = Math.min(endIndex, totalResults);
    resultText.textContent = `Showing ${showingStart} - ${showingEnd} of ${totalResults} Result${totalResults !== 1 ? 's' : ''}`;
    
    cardContainer.innerHTML = '';
    
    if (cardsToDisplay.length === 0) {
        cardContainer.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #666; font-size: 18px;">No tours found matching your criteria</div>';
        return;
    }
    
    cardsToDisplay.forEach(card => {
        const cardElement = document.createElement('div');
        cardElement.classList.add('tour-card');
        
        
cardElement.onclick = () => {
    window.location.href = `details.html?id=${card.id}`;
};

        
        cardElement.innerHTML = `
            <img src="${card.image}" alt="${card.title}">
            <div class="card-body">
                <div class="price-row">
                    <p class="price">$${card.price} <span>/Per Person</span></p>
                    <p class="duration">📅 ${card.duration} Day${card.duration !== 1 ? 's' : ''}</p>
                </div>
                <h3>📍 ${card.title}</h3>
                <p class="rating">⭐ ${card.rating} Rating</p>
            </div>
        `;
        cardContainer.appendChild(cardElement);
    });
}

// PAGINATION
function updatePagination() {
    const totalPages = Math.ceil(filteredCards.length / cardsPerPage);
    const pagination = document.querySelector('.pagination');
    
    if (!pagination) return;
    
    pagination.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevBtn = document.createElement('a');
    prevBtn.href = '#';
    prevBtn.className = 'prev';
    prevBtn.innerHTML = '&#8592;';
    prevBtn.onclick = (e) => {
        e.preventDefault();
        if (currentPage > 1) {
            currentPage--;
            displayCards();
            updatePagination();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };
    pagination.appendChild(prevBtn);
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        const pageBtn = document.createElement('a');
        pageBtn.href = '#';
        pageBtn.textContent = i;
        if (i === currentPage) pageBtn.classList.add('active');
        pageBtn.onclick = (e) => {
            e.preventDefault();
            currentPage = i;
            displayCards();
            updatePagination();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        pagination.appendChild(pageBtn);
    }
    
    // Next button (only show if not on page 4 or last page)
    if (currentPage < totalPages && currentPage < 4) {
        const nextBtn = document.createElement('a');
        nextBtn.href = '#';
        nextBtn.className = 'next';
        nextBtn.innerHTML = '&#8594;';
        nextBtn.onclick = (e) => {
            e.preventDefault();
            currentPage++;
            displayCards();
            updatePagination();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        pagination.appendChild(nextBtn);
    }
}

// SEARCH
const searchInput = document.querySelector('.search-glass input');
const searchButton = document.querySelector('.search-glass button');

if (searchButton && searchInput) {
    searchButton.addEventListener('click', () => {
        filterState.searchQuery = searchInput.value;
        applyFilters();
    });

    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            filterState.searchQuery = searchInput.value;
            applyFilters();
        }
    });

    searchInput.addEventListener('input', () => {
        filterState.searchQuery = searchInput.value;
        applyFilters();
    });
}

// PRICE RANGE SLIDER
const minSlider = document.getElementById("minRange");
const maxSlider = document.getElementById("maxRange");
const minText = document.getElementById("minRangeValue");
const maxText = document.getElementById("maxRangeValue");
const slider = document.getElementById("priceRange");

function updateRange() {
    let minVal = parseInt(minSlider.value);
    let maxVal = parseInt(maxSlider.value);

    if (minVal > maxVal - 10) {
        minVal = maxVal - 10;
        minSlider.value = minVal;
    }

    if (maxVal < minVal + 10) {
        maxVal = minVal + 10;
        maxSlider.value = maxVal;
    }

    const minPercent = (minVal / 1000) * 100;
    const maxPercent = (maxVal / 1000) * 100;

    slider.style.setProperty('--minPos', minPercent + "%");
    slider.style.setProperty('--maxPos', maxPercent + "%");

    minText.textContent = "$" + minVal;
    maxText.textContent = "$" + maxVal;

    minText.style.left = `calc(${minPercent}%)`;
    maxText.style.left = `calc(${maxPercent}%)`;
    
    filterState.minPrice = minVal;
    filterState.maxPrice = maxVal;
    applyFilters();
}

if (minSlider && maxSlider) {
    updateRange();
    minSlider.addEventListener("input", updateRange);
    maxSlider.addEventListener("input", updateRange);
}

// DURATION FILTERS
const durationCheckboxes = document.querySelectorAll('[id^="dur-"]');
durationCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', () => {
        const value = checkbox.id.replace('dur-', '');
        if (checkbox.checked) {
            filterState.durations.push(value);
        } else {
            filterState.durations = filterState.durations.filter(d => d !== value);
        }
        applyFilters();
    });
});

// CATEGORY FILTERS
const categoryCheckboxes = document.querySelectorAll('[id^="cat-"]');
categoryCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', () => {
        const value = checkbox.id.replace('cat-', '');
        if (checkbox.checked) {
            filterState.categories.push(value);
        } else {
            filterState.categories = filterState.categories.filter(c => c !== value);
        }
        applyFilters();
    });
});

// AI MODAL
// Open modal
document.querySelector(".ask-ai-btn").addEventListener("click", () => {
  document.getElementById("aiModal").classList.add("active");
});

// Close modal
document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("aiModal").classList.remove("active");
});

// Close when clicking outside
document.getElementById("aiModal").addEventListener("click", (e) => {
  if (e.target.id === "aiModal") {
    document.getElementById("aiModal").classList.remove("active");
  }
});

// Send message
document.getElementById("aiSendBtn").addEventListener("click", sendMessage);
document.getElementById("aiUserInput").addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() {
  let input = document.getElementById("aiUserInput");
  if (input.value.trim() === "") return;

  const userMsg = input.value;
  addMessage(userMsg, "user");
  input.value = "";

  // Disable send button
  document.getElementById("aiSendBtn").disabled = true;

  // Show typing indicator
  addMessage("Thinking...", "bot", true);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_CONFIG.GROK_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are a friendly AI travel assistant helping users find perfect tours." },
          { role: "user", content: userMsg }
        ]
      })
    });

    const data = await response.json();

    // Remove typing indicator
    removeTyping();

    // Add AI response
    if (data.choices && data.choices[0]) {
      addMessage(data.choices[0].message.content, "bot");
    } else {
      addMessage("Sorry, I couldn't get a response. Please try again!", "bot");
    }
  } catch (error) {
    removeTyping();
    addMessage("Oops! Something went wrong. Please check your API key and try again.", "bot");
    console.error(error);
  }

  // Re-enable send button
  document.getElementById("aiSendBtn").disabled = false;
}

// Add message to chat
function addMessage(text, sender, isTyping = false) {
  const box = document.getElementById("aiChatBox");
  let messageDiv = document.createElement("div");

  // Format the text
  let formattedText = text
    .replace(/### (.+?)(\n|$)/g, '<h3 class="ai-heading">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/- Highlights:/g, '<div class="highlight-tag">✨ Highlights</div>')
    .replace(/- Activities:/g, '<div class="activity-tag">🎯 Activities</div>')
    .replace(/### Tips for Planning:/g, '<div class="tips-section"><h3>💡 Tips for Planning</h3>')
    .replace(/- Weather:/g, '<strong>Weather:</strong>')
    .replace(/- Budget:/g, '<strong>Budget:</strong>')
    .replace(/- Interests:/g, '<strong>Interests:</strong>')
    .replace(/\n- /g, '<br>• ')
    .replace(/\n\n/g, '</div><div class="message-block">')
    .replace(/\n/g, '<br>');

  formattedText = `<div class="message-block">${formattedText}</div>`;

  if (sender === "user") {
    messageDiv.className = "chat-message user-message";
    messageDiv.innerHTML = `
      <div class="message-avatar user-avatar">👤</div>
      <div class="message-content">${formattedText}</div>
    `;
  } else {
    messageDiv.className = "chat-message ai-message";
    messageDiv.innerHTML = `
      <div class="message-avatar ai-avatar">🤖</div>
      <div class="message-content">${formattedText}</div>
    `;
    if (isTyping) {
      messageDiv.id = "typingMsg";
    }
  }

  box.appendChild(messageDiv);
  box.scrollTop = box.scrollHeight;
}

function removeTyping() {
  let typingMsg = document.getElementById("typingMsg");
  if (typingMsg) typingMsg.remove();
}
