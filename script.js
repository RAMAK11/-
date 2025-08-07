// Global variables
let isAdmin = false;
let currentEditingProperty = null;

// DOM elements
const adminBtn = document.getElementById('adminBtn');
const adminModal = document.getElementById('adminModal');
const adminPanel = document.getElementById('adminPanel');
const propertyModal = document.getElementById('propertyModal');
const loginForm = document.getElementById('loginForm');
const propertyForm = document.getElementById('propertyForm');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const propertyTypeFilter = document.getElementById('propertyTypeFilter');
const propertiesGrid = document.getElementById('propertiesGrid');
const adminPropertiesGrid = document.getElementById('adminPropertiesGrid');
const loadingSpinner = document.getElementById('loadingSpinner');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadProperties();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Admin button
    adminBtn.addEventListener('click', function() {
        if (isAdmin) {
            showAdminPanel();
        } else {
            showAdminModal();
        }
    });

    // Login form
    loginForm.addEventListener('submit', handleLogin);

    // Property form
    propertyForm.addEventListener('submit', handlePropertySubmit);

    // Search functionality
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    propertyTypeFilter.addEventListener('change', performSearch);

    // Modal close buttons
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            closeModal(this.closest('.modal'));
        });
    });

    // Cancel buttons
    document.querySelectorAll('.cancel-btn').forEach(cancelBtn => {
        cancelBtn.addEventListener('click', function() {
            closeModal(this.closest('.modal'));
        });
    });

    // Add property button
    document.getElementById('addPropertyBtn').addEventListener('click', function() {
        currentEditingProperty = null;
        document.getElementById('propertyModalTitle').textContent = 'إضافة عقار جديد';
        propertyForm.reset();
        document.getElementById('imagePreview').innerHTML = '';
        showModal(propertyModal);
    });

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Image upload preview
    document.getElementById('propertyImage').addEventListener('change', handleImagePreview);

    // Close modals when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target);
        }
    });
}

// Check authentication status
async function checkAuthStatus() {
    try {
        const response = await fetch('/api/check-auth');
        const data = await response.json();
        isAdmin = data.is_admin;
        
        if (isAdmin) {
            adminBtn.textContent = 'لوحة الإدارة';
            adminBtn.innerHTML = '<i class="fas fa-cog"></i> لوحة الإدارة';
        } else {
            adminBtn.textContent = 'تسجيل الدخول';
            adminBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> تسجيل الدخول';
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(loginForm);
    const loginData = {
        username: formData.get('username'),
        password: formData.get('password')
    };

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(loginData)
        });

        const data = await response.json();

        if (data.success) {
            isAdmin = true;
            closeModal(adminModal);
            showAdminPanel();
            adminBtn.innerHTML = '<i class="fas fa-cog"></i> لوحة الإدارة';
            showNotification('تم تسجيل الدخول بنجاح', 'success');
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('حدث خطأ في تسجيل الدخول', 'error');
    }
}

// Handle logout
async function handleLogout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });

        if (response.ok) {
            isAdmin = false;
            adminPanel.style.display = 'none';
            adminBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> تسجيل الدخول';
            showNotification('تم تسجيل الخروج بنجاح', 'success');
        }
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Load properties
async function loadProperties(searchTerm = '', propertyType = '') {
    showLoading(true);
    
    try {
        let url = '/api/properties';
        const params = new URLSearchParams();
        
        if (searchTerm) params.append('search', searchTerm);
        if (propertyType) params.append('type', propertyType);
        
        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        const properties = await response.json();

        displayProperties(properties);
        
        if (isAdmin) {
            displayAdminProperties(properties);
        }
    } catch (error) {
        console.error('Error loading properties:', error);
        showNotification('حدث خطأ في تحميل العقارات', 'error');
    } finally {
        showLoading(false);
    }
}

// Display properties
function displayProperties(properties) {
    if (properties.length === 0) {
        propertiesGrid.innerHTML = '<div class="no-properties"><p>لا توجد عقارات متاحة حالياً</p></div>';
        return;
    }

    propertiesGrid.innerHTML = properties.map(property => `
        <div class="property-card">
            ${property.is_featured ? '<div class="featured-badge">مميز</div>' : ''}
            <img src="${property.image_filename ? '/uploads/' + property.image_filename : '/placeholder.jpg'}" 
                 alt="${property.title}" class="property-image" 
                 onerror="this.src='/placeholder.jpg'">
            <div class="property-content">
                <h3 class="property-title">${property.title}</h3>
                <div class="property-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${property.location}
                </div>
                <div class="property-details">
                    <span><i class="fas fa-home"></i> ${property.property_type}</span>
                    <span><i class="fas fa-expand-arrows-alt"></i> ${property.area} م²</span>
                    ${property.bedrooms > 0 ? `<span><i class="fas fa-bed"></i> ${property.bedrooms}</span>` : ''}
                </div>
                <div class="property-price">${formatPrice(property.price)} ريال</div>
                <p class="property-description">${property.description.substring(0, 100)}...</p>
                <div class="property-actions">
                    <a href="https://wa.me/966${property.contact_phone}?text=مرحباً، أريد الاستفسار عن العقار: ${property.title}" 
                       target="_blank" class="contact-btn">
                        <i class="fab fa-whatsapp"></i>
                        تواصل معنا
                    </a>
                </div>
            </div>
        </div>
    `).join('');
}

// Display admin properties
function displayAdminProperties(properties) {
    if (properties.length === 0) {
        adminPropertiesGrid.innerHTML = '<div class="no-properties"><p>لا توجد عقارات مضافة</p></div>';
        return;
    }

    adminPropertiesGrid.innerHTML = properties.map(property => `
        <div class="property-card">
            ${property.is_featured ? '<div class="featured-badge">مميز</div>' : ''}
            <img src="${property.image_filename ? '/uploads/' + property.image_filename : '/placeholder.jpg'}" 
                 alt="${property.title}" class="property-image"
                 onerror="this.src='/placeholder.jpg'">
            <div class="property-content">
                <h3 class="property-title">${property.title}</h3>
                <div class="property-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${property.location}
                </div>
                <div class="property-details">
                    <span><i class="fas fa-home"></i> ${property.property_type}</span>
                    <span><i class="fas fa-expand-arrows-alt"></i> ${property.area} م²</span>
                    ${property.bedrooms > 0 ? `<span><i class="fas fa-bed"></i> ${property.bedrooms}</span>` : ''}
                </div>
                <div class="property-price">${formatPrice(property.price)} ريال</div>
                <p class="property-description">${property.description.substring(0, 100)}...</p>
                <div class="property-actions">
                    <button class="edit-btn" onclick="editProperty(${property.id})">
                        <i class="fas fa-edit"></i> تعديل
                    </button>
                    <button class="delete-btn" onclick="deleteProperty(${property.id})">
                        <i class="fas fa-trash"></i> حذف
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Perform search
function performSearch() {
    const searchTerm = searchInput.value.trim();
    const propertyType = propertyTypeFilter.value;
    loadProperties(searchTerm, propertyType);
}

// Handle property form submission
async function handlePropertySubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(propertyForm);
    
    // Upload image first if selected
    let imageFilename = null;
    const imageFile = document.getElementById('propertyImage').files[0];
    
    if (imageFile) {
        const uploadFormData = new FormData();
        uploadFormData.append('file', imageFile);
        
        try {
            const uploadResponse = await fetch('/api/upload', {
                method: 'POST',
                body: uploadFormData
            });
            
            if (uploadResponse.ok) {
                const uploadData = await uploadResponse.json();
                imageFilename = uploadData.filename;
            }
        } catch (error) {
            console.error('Image upload error:', error);
        }
    }
    
    // Prepare property data
    const propertyData = {
        title: formData.get('title'),
        description: formData.get('description'),
        price: parseFloat(formData.get('price')),
        location: formData.get('location'),
        property_type: formData.get('property_type'),
        area: parseFloat(formData.get('area')),
        bedrooms: parseInt(formData.get('bedrooms')) || 0,
        bathrooms: parseInt(formData.get('bathrooms')) || 0,
        is_featured: document.getElementById('propertyFeatured').checked
    };
    
    if (imageFilename) {
        propertyData.image_filename = imageFilename;
    }
    
    try {
        let url = '/api/properties';
        let method = 'POST';
        
        if (currentEditingProperty) {
            url += '/' + currentEditingProperty;
            method = 'PUT';
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(propertyData)
        });
        
        if (response.ok) {
            closeModal(propertyModal);
            loadProperties();
            showNotification(currentEditingProperty ? 'تم تحديث العقار بنجاح' : 'تم إضافة العقار بنجاح', 'success');
        } else {
            const errorData = await response.json();
            showNotification(errorData.error || 'حدث خطأ في حفظ العقار', 'error');
        }
    } catch (error) {
        console.error('Property save error:', error);
        showNotification('حدث خطأ في حفظ العقار', 'error');
    }
}

// Edit property
async function editProperty(propertyId) {
    try {
        const response = await fetch(`/api/properties/${propertyId}`);
        const property = await response.json();
        
        currentEditingProperty = propertyId;
        document.getElementById('propertyModalTitle').textContent = 'تعديل العقار';
        
        // Fill form with property data
        document.getElementById('propertyTitle').value = property.title;
        document.getElementById('propertyDescription').value = property.description;
        document.getElementById('propertyPrice').value = property.price;
        document.getElementById('propertyLocation').value = property.location;
        document.getElementById('propertyType').value = property.property_type;
        document.getElementById('propertyArea').value = property.area;
        document.getElementById('propertyBedrooms').value = property.bedrooms;
        document.getElementById('propertyBathrooms').value = property.bathrooms;
        document.getElementById('propertyFeatured').checked = property.is_featured;
        
        // Show current image if exists
        const imagePreview = document.getElementById('imagePreview');
        if (property.image_filename) {
            imagePreview.innerHTML = `<img src="/uploads/${property.image_filename}" alt="Current image">`;
        } else {
            imagePreview.innerHTML = '';
        }
        
        showModal(propertyModal);
    } catch (error) {
        console.error('Error loading property for edit:', error);
        showNotification('حدث خطأ في تحميل بيانات العقار', 'error');
    }
}

// Delete property
async function deleteProperty(propertyId) {
    if (!confirm('هل أنت متأكد من حذف هذا العقار؟')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/properties/${propertyId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadProperties();
            showNotification('تم حذف العقار بنجاح', 'success');
        } else {
            const errorData = await response.json();
            showNotification(errorData.error || 'حدث خطأ في حذف العقار', 'error');
        }
    } catch (error) {
        console.error('Delete property error:', error);
        showNotification('حدث خطأ في حذف العقار', 'error');
    }
}

// Handle image preview
function handleImagePreview(e) {
    const file = e.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

// Show admin modal
function showAdminModal() {
    showModal(adminModal);
}

// Show admin panel
function showAdminPanel() {
    adminPanel.style.display = 'block';
    loadProperties(); // Reload to show admin actions
    document.querySelector('#properties').scrollIntoView({ behavior: 'smooth' });
}

// Show modal
function showModal(modal) {
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Close modal
function closeModal(modal) {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Show loading spinner
function showLoading(show) {
    loadingSpinner.style.display = show ? 'block' : 'none';
    propertiesGrid.style.display = show ? 'none' : 'grid';
}

// Format price with commas
function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 3000;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#6c757d'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        animation: slideInRight 0.3s ease;
        max-width: 300px;
    `;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
    
    // Close button functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 18px;
        cursor: pointer;
        padding: 0;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
`;
document.head.appendChild(notificationStyles);

