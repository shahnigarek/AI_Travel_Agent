
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('contactForm');
    
    if (!form) {
        console.error('Contact form not found!');
        return;
    }
    
    const submitBtn = form.querySelector('input[type="submit"]');
    
    // Add name attributes to form fields for easier access
    const inputs = {
        fullName: form.querySelector('input[placeholder="Full Name"]'),
        subject: form.querySelector('input[placeholder="Subject"]'),
        email: form.querySelector('input[placeholder="Your Email"]'),
        phone: form.querySelector('input[placeholder="Phone"]'),
        message: form.querySelector('textarea')
    };
    
    // Email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    // Phone validation regex (basic - accepts various formats)
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    
    function showError(input, message) {
        removeError(input);
        const error = document.createElement('span');
        error.className = 'error-message';
        error.style.color = '#e74c3c';
        error.style.fontSize = '12px';
        error.style.display = 'block';
        error.style.marginTop = '5px';
        error.textContent = message;
        input.parentElement.appendChild(error);
        input.style.borderColor = '#e74c3c';
    }

    function removeError(input) {
        const error = input.parentElement.querySelector('.error-message');
        if (error) {
            error.remove();
        }
        input.style.borderColor = '';
    }
    
    // Validate individual field
    function validateField(input, fieldName) {
        const value = input.value.trim();
        
        if (!value) {
            showError(input, `${fieldName} is required`);
            return false;
        }
        
        if (input === inputs.email && !emailRegex.test(value)) {
            showError(input, 'Please enter a valid email address');
            return false;
        }
        
        if (input === inputs.phone && !phoneRegex.test(value)) {
            showError(input, 'Please enter a valid phone number');
            return false;
        }
        
        if (input === inputs.message && value.length < 10) {
            showError(input, 'Message must be at least 10 characters');
            return false;
        }
        
        removeError(input);
        return true;
    }
    
    // Add real-time validation
    Object.entries(inputs).forEach(([key, input]) => {
        input.addEventListener('blur', function() {
            const fieldNames = {
                fullName: 'Full Name',
                subject: 'Subject',
                email: 'Email',
                phone: 'Phone',
                message: 'Message'
            };
            validateField(input, fieldNames[key]);
        });
        
        input.addEventListener('input', function() {
            if (input.parentElement.querySelector('.error-message')) {
                removeError(input);
            }
        });
    });
    
    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Remove all previous errors
        Object.values(inputs).forEach(input => removeError(input));

        const validations = [
            validateField(inputs.fullName, 'Full Name'),
            validateField(inputs.subject, 'Subject'),
            validateField(inputs.email, 'Email'),
            validateField(inputs.phone, 'Phone'),
            validateField(inputs.message, 'Message')
        ];
        
        // Check if all validations passed
        if (validations.every(v => v === true)) {
            submitBtn.disabled = true;
            submitBtn.value = 'Sending...';
            
            // Collect form data
            const formData = {
                fullName: inputs.fullName.value.trim(),
                subject: inputs.subject.value.trim(),
                email: inputs.email.value.trim(),
                phone: inputs.phone.value.trim(),
                message: inputs.message.value.trim()
            };
            
            // Simulate form submission
            setTimeout(() => {
                console.log('Form Data:', formData);
                showSuccessMessage();
                form.reset();
                submitBtn.disabled = false;
                submitBtn.value = 'Submit Now';
            }, 1500);
            
        }
    });
    
    function showSuccessMessage() {
        const successMsg = document.createElement('div');
        successMsg.className = 'success-message';
        successMsg.style.cssText = `
            background: #2ecc71;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            margin-bottom: 20px;
            text-align: center;
            font-weight: bold;
            animation: slideIn 0.5s ease-out;
        `;
        successMsg.textContent = '✓ Thank you! Your message has been sent successfully.';
        
        const heading = form.querySelector('.contact-d-head');
        if (heading) {
            heading.insertAdjacentElement('afterend', successMsg);
        } else {
            form.insertBefore(successMsg, form.firstChild);
        }
        
        setTimeout(() => {
            successMsg.style.transition = 'opacity 0.5s';
            successMsg.style.opacity = '0';
            setTimeout(() => successMsg.remove(), 500);
        }, 4000);
    }
});