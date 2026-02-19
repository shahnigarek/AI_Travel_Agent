document.addEventListener('DOMContentLoaded', function() {
    
    const findNowBtn = document.getElementById('findNowBtn');
    const locationInput = document.getElementById('locationInput');
    const durationSelect = document.getElementById('durationSelect');
    const travelTypeSelect = document.getElementById('travelTypeSelect');
    const resultsContainer = document.getElementById('searchResults');
    
    if (!findNowBtn || !locationInput || !durationSelect || !travelTypeSelect || !resultsContainer) {
        console.error('ERROR: Some form elements are missing! Check your IDs.');
        return;
    }
    
    findNowBtn.addEventListener('click', function(e) {
        e.preventDefault();
        performSearch();
    });
    
    locationInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSearch();
        }
    });

    function performSearch() {
        const location = locationInput.value.trim().toLowerCase();
        const duration = durationSelect.value;
        const travelTypeValue = travelTypeSelect.value;
        const travelType = travelTypeSelect.options[travelTypeSelect.selectedIndex].text;

        let results = tourPackages;
        
        if (location !== '') {
            results = results.filter(tour => 
            tour.location.toLowerCase().includes(location)
            );
        }
        
        if (duration !== '') {
            results = results.filter(tour => 
                tour.duration === parseInt(duration)
            );
        }
        
        if (travelTypeValue !== '0') {
            results = results.filter(tour => 
                tour.type === travelType
            );
        }
        
        displayResults(results, location, duration, travelType, travelTypeValue);
        
        setTimeout(() => {
            resultsContainer.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }, 100);
    }
    
    function displayResults(results, location, duration, travelType, travelTypeValue) {
        resultsContainer.classList.add('show');
        
        let searchInfo = [];
        if (location) searchInfo.push(`"${location}"`);
        if (duration) searchInfo.push(`${duration} days`);
        if (travelTypeValue !== '0') searchInfo.push(travelType);
        
        let html = '<div class="results-header">';
        html += '<h3>Search Results';
        if (searchInfo.length > 0) {
            html += ` for ${searchInfo.join(', ')}`;
        }
        html += '</h3>';
        html += `<p>Found ${results.length} tour(s)</p>`;
        html += '</div>';
        html += '<div class="results-content">';
        
        if (results.length === 0) {
            html += `
                <div class="no-results">
                    <i class='bx bx-search-alt-2'></i>
                    <h4>No Tours Found</h4>
                    <p>Try adjusting your search criteria</p>
                </div>
            `;
        } else {
            results.forEach(tour => {
                html += `
                    <div class="result-card" data-tour-id="${tour.id}" style="cursor: pointer; transition: transform 0.3s ease, box-shadow 0.3s ease;">
                        <div class="result-card-content">
                            <h4>${tour.name}</h4>
                            <p><i class='bx bx-map'></i> <strong>Location:</strong> ${tour.location}</p>
                            <p><i class='bx bx-category'></i> <strong>Type:</strong> ${tour.type}</p>
                            <p><i class='bx bx-time'></i> <strong>Duration:</strong> ${tour.duration} Days</p>
                            <p>${tour.description}</p>
                            <p class="price">$${tour.price} per person</p>
                        </div>
                        <div class="result-card-image">
                            <img src="${tour.image}" alt="${tour.name}">
                        </div>
                    </div>
                `;
            });
        }
        
        html += '</div>';
        resultsContainer.innerHTML = html;
        
        // Add click handlers to result cards after they're rendered
        setTimeout(() => {
            const resultCards = resultsContainer.querySelectorAll('.result-card');
            resultCards.forEach(card => {
                const tourId = card.getAttribute('data-tour-id');
                
                // Click event - navigate to details page
                card.addEventListener('click', function() {
                    window.location.href = `details.html?id=${tourId}`;
                });
                
                // Hover effects
                card.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateY(-5px)';
                    this.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.15)';
                });
                
                card.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateY(0)';
                    this.style.boxShadow = '';
                });
            });
        }, 50);
    }
});