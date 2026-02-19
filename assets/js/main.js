// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    const reviewForm = document.querySelector('.p-review-input form');
    const reviewList = document.querySelector('.p-review ul');
    
    // Clear existing hardcoded reviews and load saved ones
    reviewList.innerHTML = '';
    loadSavedReviews();
    
    
    // Star rating functionality
    const ratingStars = document.querySelectorAll('.input-rating i');
    let selectedRating = 0;
    
    ratingStars.forEach((star, index) => {
        star.addEventListener('click', function() {
            selectedRating = index + 1;
            updateStarDisplay();
        });
        
        star.addEventListener('mouseenter', function() {
            highlightStars(index + 1);
        });
    });
    
    document.querySelector('.input-rating').addEventListener('mouseleave', function() {
        updateStarDisplay();
    });
    
    function highlightStars(count) {
        ratingStars.forEach((star, index) => {
            if (index < count) {
                star.classList.remove('bx-star');
                star.classList.add('bxs-star');
            } else {
                star.classList.remove('bxs-star');
                star.classList.add('bx-star');
            }
        });
    }
    
    function updateStarDisplay() {
        highlightStars(selectedRating);
    }
    
    // Form submission handler
    reviewForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Get form values
        const fullName = reviewForm.querySelector('input[placeholder="Your Full Name"]').value.trim();
        const email = reviewForm.querySelector('input[placeholder="Your Email"]').value.trim();
        const tourType = reviewForm.querySelector('input[placeholder="Tour Type"]').value.trim();
        const message = reviewForm.querySelector('textarea').value.trim();
        
        // Validate form
        if (!fullName || !email || !message) {
            alert('Please fill in all required fields (Name, Email, and Message)');
            return;
        }
        
        if (selectedRating === 0) {
            alert('Please select a rating');
            return;
        }
        
        // Create review ID
        const reviewId = 'review_' + Date.now();
        
        // Save review
        saveReview({
            id: reviewId,
            name: fullName,
            email: email,
            tourType: tourType,
            message: message,
            rating: selectedRating,
            timestamp: new Date().toISOString(),
            replies: []
        });
        
        // Reload all reviews
        reviewList.innerHTML = '';
        loadSavedReviews();
        
        // Reset form
        reviewForm.reset();
        selectedRating = 0;
        updateStarDisplay();
        
        // Scroll to the new review
        const newReviewElement = document.getElementById(reviewId);
        if (newReviewElement) {
            newReviewElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // Add a highlight effect
            newReviewElement.style.backgroundColor = '#fff3cd';
            setTimeout(() => {
                newReviewElement.style.transition = 'background-color 1s ease';
                newReviewElement.style.backgroundColor = '';
            }, 2000);
        }
    });
    
   
    
    function createReviewElement(review) {
        const li = document.createElement('li');
        li.className = 'p-review-card';
        li.id = review.id;
        
        // Get date and time
        const date = new Date(review.timestamp);
        const dateStr = date.toLocaleDateString('en-US', { 
            day: 'numeric', 
            month: 'long', 
            year: 'numeric' 
        });
        const timeStr = date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        });
        
        // Generate star HTML
        let starsHTML = '';
        for (let i = 0; i < 5; i++) {
            if (i < review.rating) {
                starsHTML += "<li><i class='bx bxs-star'></i></li>";
            } else {
                starsHTML += "<li><i class='bx bx-star'></i></li>";
            }
        }
        
        // Generate replies HTML
        let repliesHTML = '';
        if (review.replies && review.replies.length > 0) {
            repliesHTML = '<div class="replies-container">';
            review.replies.forEach((reply, index) => {
                const replyDate = new Date(reply.timestamp);
                const replyDateStr = replyDate.toLocaleDateString('en-US', { 
                    day: 'numeric', 
                    month: 'short', 
                    year: 'numeric' 
                });
                const replyTimeStr = replyDate.toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: true 
                });
                
                repliesHTML += `
                    <div class="reply-item">
                        <div class="reply-header">
                            <div class="reply-user-info">
                               <div class="p-reviewr-img">
    <img src="assets/images/user.png" alt="user" />
</div>

                                <strong>${escapeHtml(reply.name)}</strong>
                            </div>
                            <div class="reply-actions">
                                <span class="reply-date">${replyDateStr} ${replyTimeStr}</span>
                                <button class="delete-reply-btn" data-review-id="${review.id}" data-reply-index="${index}" title="Delete reply">
                                    <i class='bx bx-trash'></i>
                                </button>
                            </div>
                        </div>
                        <p class="reply-text">${escapeHtml(reply.message)}</p>
                    </div>
                `;
            });
            repliesHTML += '</div>';
        }
        
        li.innerHTML = `
            <div class="p-review-info">
<div class="p-reviewr-img">
    <img src="assets/images/user.png" alt="user" />
</div>

                <div class="p-reviewer-info">
                    <strong>${escapeHtml(review.name)}</strong>
                    <p>${dateStr} ${timeStr}</p>
                    <ul class="review-star">
                        ${starsHTML}
                    </ul>
                </div>
            </div>
            <div class="p-review-texts">
                <p>${escapeHtml(review.message)}</p>
            </div>
            ${repliesHTML}
            <div class="review-actions">
                <a href="#" class="r-reply-btn" data-review-id="${review.id}">
                    <i class='bx bx-reply'></i> Reply
                </a>
<button class="delete-review-btn" data-review-id="${review.id}" title="Delete review">
    <i class='bx bx-trash'></i>
</button>
            </div>
            <div class="reply-form-container" style="display: none;">
                <div class="reply-form-inner">
                    <input type="text" class="reply-name-input" placeholder="Your Name" required>
                    <textarea class="reply-message-input" placeholder="Write your reply..." rows="3" required></textarea>
                    <div class="reply-form-buttons">
                        <button class="reply-submit-btn" data-review-id="${review.id}">Submit Reply</button>
                        <button class="reply-cancel-btn">Cancel</button>
                    </div>
                </div>
            </div>
        `;
        
        return li;
    }
    
    // Helper function to escape HTML and prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Save review
    function saveReview(review) {
        let reviews = getReviews();
        reviews.unshift(review);
        localStorage.setItem('tourReviews', JSON.stringify(reviews));
    }
    
    // Get all reviews
    function getReviews() {
        const reviews = localStorage.getItem('tourReviews');
        return reviews ? JSON.parse(reviews) : [];
    }
    
    // Delete review
    function deleteReview(reviewId) {
        if (!confirm('Are you sure you want to delete this review?')) {
            return;
        }
        
        let reviews = getReviews();
        reviews = reviews.filter(r => r.id !== reviewId);
        localStorage.setItem('tourReviews', JSON.stringify(reviews));
        
        // Reload reviews
        reviewList.innerHTML = '';
        loadSavedReviews();
      
    }
    
    // Delete reply
    function deleteReply(reviewId, replyIndex) {
        if (!confirm('Are you sure you want to delete this reply?')) {
            return;
        }
        
        let reviews = getReviews();
        const review = reviews.find(r => r.id === reviewId);
        
        if (review && review.replies) {
            review.replies.splice(replyIndex, 1);
            localStorage.setItem('tourReviews', JSON.stringify(reviews));
            
            // Reload reviews
            reviewList.innerHTML = '';
            loadSavedReviews();
        }
    }
    
    // Load saved reviews
    function loadSavedReviews() {
        const reviews = getReviews();
        reviews.forEach(review => {
            const reviewElement = createReviewElement(review);
            reviewList.appendChild(reviewElement);
        });
        
        // Attach event listeners
        attachReplyListeners();
        attachDeleteListeners();
    }
    
    // Attach delete button listeners
    function attachDeleteListeners() {
        // Delete review buttons
        document.querySelectorAll('.delete-review-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const reviewId = this.getAttribute('data-review-id');
                deleteReview(reviewId);
            });
        });
        
        // Delete reply buttons
        document.querySelectorAll('.delete-reply-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const reviewId = this.getAttribute('data-review-id');
                const replyIndex = parseInt(this.getAttribute('data-reply-index'));
                deleteReply(reviewId, replyIndex);
            });
        });
    }
    
    // Attach reply button listeners
    function attachReplyListeners() {
        // Reply button click
        document.querySelectorAll('.r-reply-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                const reviewCard = this.closest('.p-review-card');
                const replyForm = reviewCard.querySelector('.reply-form-container');
                
                // Close all other reply forms
                document.querySelectorAll('.reply-form-container').forEach(form => {
                    if (form !== replyForm) {
                        form.style.display = 'none';
                    }
                });
                
                // Toggle this reply form
                if (replyForm.style.display === 'none') {
                    replyForm.style.display = 'block';
                    replyForm.querySelector('.reply-name-input').focus();
                } else {
                    replyForm.style.display = 'none';
                }
            });
        });
        
        // Submit reply button
        document.querySelectorAll('.reply-submit-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const reviewId = this.getAttribute('data-review-id');
                const reviewCard = this.closest('.p-review-card');
                const nameInput = reviewCard.querySelector('.reply-name-input');
                const messageInput = reviewCard.querySelector('.reply-message-input');
                
                const name = nameInput.value.trim();
                const message = messageInput.value.trim();
                
                if (!name || !message) {
                    alert('Please fill in all fields');
                    return;
                }
                
                // Save reply
                addReply(reviewId, {
                    name: name,
                    message: message,
                    timestamp: new Date().toISOString()
                });
                
                // Reload reviews
                reviewList.innerHTML = '';
                loadSavedReviews();
                
                // Scroll to updated review
                const updatedReview = document.getElementById(reviewId);
                if (updatedReview) {
                    updatedReview.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        });
        
        // Cancel reply button
        document.querySelectorAll('.reply-cancel-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const replyForm = this.closest('.reply-form-container');
                replyForm.style.display = 'none';
                replyForm.querySelector('.reply-name-input').value = '';
                replyForm.querySelector('.reply-message-input').value = '';
            });
        });
    }
    
    // Add reply to review
    function addReply(reviewId, reply) {
        let reviews = getReviews();
        const review = reviews.find(r => r.id === reviewId);
        
        if (review) {
            if (!review.replies) {
                review.replies = [];
            }
            review.replies.push(reply);
            localStorage.setItem('tourReviews', JSON.stringify(reviews));
        }
    }
    
    
   
});