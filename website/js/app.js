// Main Application Script for Venkata Ranga Computer Embroidery

// =============================================================
// OPTIONAL: CLOUD SYNC CONFIGURATION (FIREBASE REALTIME DATABASE)
// =============================================================
// Paste your Firebase Database URL below to share changes across all devices!
// Example: "https://your-project-id-default-rtdb.firebaseio.com"
// Make sure to allow read/write in your Firebase Database rules.
const FIREBASE_DB_URL = ""; 

// State helper functions
const getDB = (key) => JSON.parse(localStorage.getItem(key));
const setDB = (key, data) => localStorage.setItem(key, JSON.stringify(data));

// State variables
let services = getDB("vr_services") || [];
let gallery = getDB("vr_gallery") || [];
let testimonials = getDB("vr_testimonials") || [];
let settings = getDB("vr_settings") || {};
let inquiries = getDB("vr_inquiries") || [];

let activeLightboxIndex = -1;
let currentGalleryFilter = "all";
let currentGallerySearch = "";

// Image compression helper (keeps base64 string small to avoid storage quota errors)
function compressImage(file, maxWidth, maxHeight, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to web-friendly JPEG and compress
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

// Synchronize state with Firebase Database or Local Storage
async function loadDatabase() {
  if (FIREBASE_DB_URL) {
    try {
      const cleanUrl = FIREBASE_DB_URL.replace(/\/$/, "");
      const res = await fetch(`${cleanUrl}/vr_data.json`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          services = data.services || [];
          gallery = data.gallery || [];
          testimonials = data.testimonials || [];
          settings = data.settings || {};
          inquiries = data.inquiries || [];
          
          // Cache locally in case offline
          setDB("vr_services", services);
          setDB("vr_gallery", gallery);
          setDB("vr_testimonials", testimonials);
          setDB("vr_settings", settings);
          setDB("vr_inquiries", inquiries);
          return;
        }
      }
    } catch (err) {
      console.warn("Could not sync with Firebase, using local cached database instead: ", err);
    }
  }

  // Fallback to local storage
  services = getDB("vr_services") || [];
  gallery = getDB("vr_gallery") || [];
  testimonials = getDB("vr_testimonials") || [];
  settings = getDB("vr_settings") || {};
  inquiries = getDB("vr_inquiries") || [];
}

async function saveServicesDB() {
  setDB("vr_services", services);
  await syncToFirebase();
}

async function saveGalleryDB() {
  setDB("vr_gallery", gallery);
  await syncToFirebase();
}

async function saveSettingsDB() {
  setDB("vr_settings", settings);
  await syncToFirebase();
}

async function saveInquiriesDB() {
  setDB("vr_inquiries", inquiries);
  await syncToFirebase();
}

async function syncToFirebase() {
  if (!FIREBASE_DB_URL) return;
  try {
    const cleanUrl = FIREBASE_DB_URL.replace(/\/$/, "");
    const dataToSync = {
      services,
      gallery,
      testimonials,
      settings,
      inquiries
    };
    await fetch(`${cleanUrl}/vr_data.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataToSync)
    });
  } catch (err) {
    console.error("Firebase Sync Error: ", err);
  }
}

// Initialize App
document.addEventListener("DOMContentLoaded", async () => {
  await loadDatabase();
  initUI();
  setupEventListeners();
  checkAdminSession();
});

// Update UI elements with dynamic business information
function initUI() {
  // Database values are loaded by loadDatabase()

  // Update business texts
  document.querySelectorAll(".dyn-biz-name").forEach(el => el.textContent = settings.businessName);
  document.querySelectorAll(".dyn-owner-name").forEach(el => el.textContent = settings.ownerName);
  document.querySelectorAll(".dyn-experience").forEach(el => el.textContent = settings.experienceYears);
  document.querySelectorAll(".dyn-phone").forEach(el => {
    el.textContent = settings.phone;
    if (el.tagName === 'A') {
      el.href = `tel:${settings.phone}`;
    }
  });
  document.querySelectorAll(".dyn-address").forEach(el => el.textContent = settings.address);
  
  // Update WhatsApp links
  document.querySelectorAll(".dyn-whatsapp-btn").forEach(el => {
    el.href = `https://wa.me/91${settings.phone}?text=Hello%20Venkata%20Ranga%20Computer%20Embroidery%2C%20I%20would%20like%20to%20inquire%20about%20your%20services.`;
  });

  // Load Google Map Embed
  const mapIframe = document.getElementById("google-map-iframe");
  if (mapIframe && settings.googleMapsEmbed) {
    mapIframe.src = settings.googleMapsEmbed;
  }

  // Render Services on homepage
  renderHomepageServices();

  // Render Gallery on homepage
  renderHomepageGallery();

  // Seed Inquiry Form services dropdown
  populateInquiryServices();

  // Render Testimonials
  renderTestimonials();
}

// Setup all event listeners
function setupEventListeners() {
  // Navigation active links & responsive menu toggle
  const navToggle = document.getElementById("nav-toggle");
  const navLinksContainer = document.getElementById("nav-links-container");
  
  if (navToggle && navLinksContainer) {
    navToggle.addEventListener("click", () => {
      navLinksContainer.classList.toggle("active");
      navToggle.classList.toggle("active");
    });
  }

  // Close nav on link click
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      if (navLinksContainer) navLinksContainer.classList.remove("active");
      if (navToggle) navToggle.classList.remove("active");
    });
  });

  // Gallery Filters
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      currentGalleryFilter = e.target.getAttribute("data-filter");
      renderHomepageGallery();
    });
  });

  // Gallery Search
  const searchInput = document.getElementById("gallery-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      currentGallerySearch = e.target.value.toLowerCase().trim();
      renderHomepageGallery();
    });
  }

  // Lightbox Navigation
  const lightbox = document.getElementById("lightbox");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", prevLightboxImage);
  if (lightboxNext) lightboxNext.addEventListener("click", nextLightboxImage);

  // Close lightbox on clicking backdrop
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  // Close on Escape key
  document.addEventListener("keydown", (e) => {
    if (lightbox && lightbox.classList.contains("active")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prevLightboxImage();
      if (e.key === "ArrowRight") nextLightboxImage();
    }
  });

  // Customer Inquiry Form
  const inquiryForm = document.getElementById("inquiry-form");
  if (inquiryForm) {
    inquiryForm.addEventListener("submit", handleInquirySubmit);
  }

  // Drag and drop file upload visualization
  const designFileInput = document.getElementById("design-file");
  const fileDropzone = document.getElementById("file-dropzone");
  
  if (designFileInput && fileDropzone) {
    designFileInput.addEventListener("change", () => {
      if (designFileInput.files.length > 0) {
        fileDropzone.querySelector("p").textContent = `Selected: ${designFileInput.files[0].name}`;
        fileDropzone.classList.add("file-selected");
      } else {
        fileDropzone.querySelector("p").textContent = "Drag & drop design image file here, or click to upload";
        fileDropzone.classList.remove("file-selected");
      }
    });

    ["dragenter", "dragover"].forEach(eventName => {
      fileDropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        fileDropzone.classList.add("dragover");
      }, false);
    });

    ["dragleave", "drop"].forEach(eventName => {
      fileDropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        fileDropzone.classList.remove("dragover");
      }, false);
    });

    fileDropzone.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        designFileInput.files = files;
        fileDropzone.querySelector("p").textContent = `Selected: ${files[0].name}`;
        fileDropzone.classList.add("file-selected");
      }
    });
  }

  // Admin Login & Panel toggles
  const adminLoginLink = document.getElementById("admin-login-link");
  const adminLoginModal = document.getElementById("admin-login-modal");
  const closeAdminLogin = document.getElementById("close-admin-login");
  const adminLoginForm = document.getElementById("admin-login-form");

  if (adminLoginLink) {
    adminLoginLink.addEventListener("click", (e) => {
      e.preventDefault();
      if (sessionStorage.getItem("admin_logged_in") === "true") {
        showAdminDashboard();
      } else {
        adminLoginModal.classList.add("active");
        document.body.style.overflow = "hidden";
      }
    });
  }

  if (closeAdminLogin) {
    closeAdminLogin.addEventListener("click", () => {
      adminLoginModal.classList.remove("active");
      document.body.style.overflow = "auto";
    });
  }

  if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", handleAdminLogin);
  }

  // Admin Dashboard Tabs
  const adminTabs = document.querySelectorAll(".admin-tab");
  adminTabs.forEach(tab => {
    tab.addEventListener("click", (e) => {
      const targetTab = e.target.getAttribute("data-tab");
      
      adminTabs.forEach(t => t.classList.remove("active"));
      e.target.classList.add("active");

      document.querySelectorAll(".admin-section").forEach(sec => {
        sec.classList.remove("active");
      });
      document.getElementById(`admin-sec-${targetTab}`).classList.add("active");
      
      if (targetTab === "overview") renderAdminOverview();
      else if (targetTab === "gallery") renderAdminGallery();
      else if (targetTab === "services") renderAdminServices();
      else if (targetTab === "inquiries") renderAdminInquiries();
      else if (targetTab === "settings") renderAdminSettings();
    });
  });

  // Admin dashboard logout
  const adminLogoutBtn = document.getElementById("admin-logout-btn");
  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", handleAdminLogout);
  }

  // Close admin dashboard button
  const closeDashboardBtn = document.getElementById("close-dashboard-btn");
  if (closeDashboardBtn) {
    closeDashboardBtn.addEventListener("click", () => {
      document.getElementById("admin-dashboard-container").classList.remove("active");
      document.body.style.overflow = "auto";
    });
  }

  // Form submits inside admin panel
  const adminAddGalleryForm = document.getElementById("admin-add-gallery-form");
  if (adminAddGalleryForm) {
    adminAddGalleryForm.addEventListener("submit", handleAdminAddGallery);
  }

  const adminAddServiceForm = document.getElementById("admin-add-service-form");
  if (adminAddServiceForm) {
    adminAddServiceForm.addEventListener("submit", handleAdminAddService);
  }

  const adminSettingsForm = document.getElementById("admin-settings-form");
  if (adminSettingsForm) {
    adminSettingsForm.addEventListener("submit", handleAdminSaveSettings);
  }

  // Bulk delete event listeners in Admin Gallery
  const selectAllCheckbox = document.getElementById("admin-gallery-select-all");
  if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener("change", handleGallerySelectAll);
  }

  const bulkDeleteBtn = document.getElementById("admin-gallery-bulk-delete-btn");
  if (bulkDeleteBtn) {
    bulkDeleteBtn.addEventListener("click", handleGalleryBulkDelete);
  }
}

// Bulk Delete Helper functions
function updateBulkDeleteButtonState() {
  const checkboxes = document.querySelectorAll(".gallery-row-checkbox:checked");
  const bulkDeleteBtn = document.getElementById("admin-gallery-bulk-delete-btn");
  const selectedCountSpan = document.getElementById("admin-gallery-selected-count");

  if (bulkDeleteBtn) {
    if (checkboxes.length > 0) {
      bulkDeleteBtn.style.display = "inline-flex";
      if (selectedCountSpan) selectedCountSpan.textContent = checkboxes.length;
    } else {
      bulkDeleteBtn.style.display = "none";
    }
  }

  // Sync select all checkbox state
  const selectAllCheckbox = document.getElementById("admin-gallery-select-all");
  if (selectAllCheckbox) {
    const allCheckboxes = document.querySelectorAll(".gallery-row-checkbox");
    selectAllCheckbox.checked = allCheckboxes.length > 0 && checkboxes.length === allCheckboxes.length;
  }
}

function handleGallerySelectAll(e) {
  const isChecked = e.target.checked;
  document.querySelectorAll(".gallery-row-checkbox").forEach(cb => {
    cb.checked = isChecked;
  });
  updateBulkDeleteButtonState();
}

async function handleGalleryBulkDelete() {
  const checkedBoxes = document.querySelectorAll(".gallery-row-checkbox:checked");
  if (checkedBoxes.length === 0) return;

  if (confirm(`Are you sure you want to delete the ${checkedBoxes.length} selected photo(s)? This action cannot be undone.`)) {
    const idsToDelete = Array.from(checkedBoxes).map(cb => cb.getAttribute("data-id"));
    gallery = gallery.filter(item => !idsToDelete.includes(item.id));
    
    await saveGalleryDB();

    // Reset select all checkbox & hide bulk delete
    const selectAllCheckbox = document.getElementById("admin-gallery-select-all");
    if (selectAllCheckbox) selectAllCheckbox.checked = false;
    
    updateBulkDeleteButtonState();
    
    // Refresh lists
    renderAdminGallery();
    renderHomepageGallery();
    
    alert("Selected photos deleted successfully.");
  }
}

// -------------------------------------------------------------
// FRONTEND RENDERING
// -------------------------------------------------------------

function renderHomepageServices() {
  const servicesGrid = document.getElementById("services-grid");
  if (!servicesGrid) return;

  servicesGrid.innerHTML = "";
  
  if (services.length === 0) {
    servicesGrid.innerHTML = `
      <div class="col-span-full text-center text-gray-500 py-8">
        <p>No services registered. Log in to the Admin Dashboard to add services.</p>
      </div>
    `;
    return;
  }

  services.forEach(service => {
    const card = document.createElement("div");
    card.className = "service-card";
    
    // Choose icon class
    const iconClass = service.icon || "bi-cpu";
    
    card.innerHTML = `
      <div class="service-icon-box">
        <i class="bi ${iconClass}"></i>
      </div>
      <h3>${service.name}</h3>
      <p>${service.description}</p>
      <div class="card-stitch-border"></div>
    `;
    servicesGrid.appendChild(card);
  });
}

// Render dynamic gallery with search and filters
function renderHomepageGallery() {
  const galleryGrid = document.getElementById("gallery-grid");
  if (!galleryGrid) return;

  galleryGrid.innerHTML = "";

  // Apply filters
  let filtered = gallery;
  if (currentGalleryFilter !== "all") {
    filtered = filtered.filter(item => item.category === currentGalleryFilter);
  }

  // Apply search
  if (currentGallerySearch) {
    filtered = filtered.filter(item => 
      item.title.toLowerCase().includes(currentGallerySearch) || 
      item.description.toLowerCase().includes(currentGallerySearch)
    );
  }

  if (filtered.length === 0) {
    galleryGrid.innerHTML = `
      <div class="col-span-full text-center text-gray-500 py-12">
        <i class="bi bi-image-alt" style="font-size: 2.5rem; color: var(--gold);"></i>
        <p class="mt-4">No images found matching your criteria.</p>
      </div>
    `;
    return;
  }

  filtered.forEach((item, index) => {
    const col = document.createElement("div");
    col.className = "gallery-item-wrapper fade-in";
    
    col.innerHTML = `
      <div class="gallery-item-card" data-index="${index}">
        <img src="${item.image}" alt="${item.title}" loading="lazy" />
        <div class="gallery-item-overlay">
          <div class="overlay-content">
            <span class="gallery-badge">${item.category.toUpperCase()}</span>
            <h4>${item.title}</h4>
            <p>${item.description}</p>
            <button class="view-btn"><i class="bi bi-zoom-in"></i> View Work</button>
          </div>
        </div>
      </div>
    `;

    // Click handler to open lightbox
    col.querySelector(".gallery-item-card").addEventListener("click", () => {
      openLightbox(filtered, index);
    });

    galleryGrid.appendChild(col);
  });
}

function populateInquiryServices() {
  const select = document.getElementById("inquiry-service");
  if (!select) return;

  select.innerHTML = `<option value="" disabled selected>Select a Service</option>`;
  services.forEach(service => {
    const opt = document.createElement("option");
    opt.value = service.name;
    opt.textContent = service.name;
    select.appendChild(opt);
  });
  
  // Add fallback option
  const customOpt = document.createElement("option");
  customOpt.value = "Custom Computer Design";
  customOpt.textContent = "Custom Computer Design";
  select.appendChild(customOpt);
}

function renderTestimonials() {
  const wrapper = document.getElementById("testimonials-wrapper");
  if (!wrapper) return;

  wrapper.innerHTML = "";
  
  if (testimonials.length === 0) {
    wrapper.innerHTML = `<p class="text-center text-gray-500">No testimonials yet.</p>`;
    return;
  }

  testimonials.forEach(test => {
    const card = document.createElement("div");
    card.className = "testimonial-card";
    
    let stars = "";
    for (let i = 0; i < 5; i++) {
      if (i < test.rating) {
        stars += `<i class="bi bi-star-fill text-gold"></i>`;
      } else {
        stars += `<i class="bi bi-star"></i>`;
      }
    }

    card.innerHTML = `
      <div class="stars-box">${stars}</div>
      <p class="quote">"${test.comment}"</p>
      <div class="client-info">
        <div class="avatar"><i class="bi bi-person-fill"></i></div>
        <div>
          <h4>${test.name}</h4>
          <span>${test.role}</span>
        </div>
      </div>
      <div class="stitch-indicator"></div>
    `;
    wrapper.appendChild(card);
  });
}

// -------------------------------------------------------------
// LIGHTBOX SYSTEM
// -------------------------------------------------------------
let activeLightboxList = [];

function openLightbox(list, index) {
  activeLightboxList = list;
  activeLightboxIndex = index;
  
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  updateLightboxContent();
  lightbox.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  lightbox.classList.remove("active");
  document.body.style.overflow = "auto";
}

function updateLightboxContent() {
  if (activeLightboxIndex < 0 || activeLightboxIndex >= activeLightboxList.length) return;

  const item = activeLightboxList[activeLightboxIndex];
  
  const img = document.getElementById("lightbox-img");
  const caption = document.getElementById("lightbox-caption");
  const counter = document.getElementById("lightbox-counter");

  if (img) img.src = item.image;
  if (caption) {
    caption.innerHTML = `
      <h4>${item.title}</h4>
      <p>${item.description}</p>
    `;
  }
  if (counter) {
    counter.textContent = `${activeLightboxIndex + 1} of ${activeLightboxList.length}`;
  }
}

function prevLightboxImage() {
  if (activeLightboxList.length <= 1) return;
  activeLightboxIndex--;
  if (activeLightboxIndex < 0) {
    activeLightboxIndex = activeLightboxList.length - 1;
  }
  updateLightboxContent();
}

function nextLightboxImage() {
  if (activeLightboxList.length <= 1) return;
  activeLightboxIndex++;
  if (activeLightboxIndex >= activeLightboxList.length) {
    activeLightboxIndex = 0;
  }
  updateLightboxContent();
}

// -------------------------------------------------------------
// INQUIRY FORM SUBMISSION
// -------------------------------------------------------------

function handleInquirySubmit(e) {
  e.preventDefault();
  
  const name = document.getElementById("inquiry-name").value.trim();
  const phone = document.getElementById("inquiry-phone").value.trim();
  const service = document.getElementById("inquiry-service").value;
  const qty = document.getElementById("inquiry-qty").value || 1;
  const msg = document.getElementById("inquiry-msg").value.trim();
  const fileInput = document.getElementById("design-file");

  if (!name || !phone || !service) {
    alert("Please fill in all required fields.");
    return;
  }

  // Show a loading text or indicator
  const submitBtn = e.target.querySelector("button[type='submit']");
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<i class="bi bi-hourglass-split"></i> Compressing & Saving...`;

  // Handle file conversion to save locally
  const saveInquiry = async (fileData) => {
    const newInquiry = {
      id: "inq-" + Date.now(),
      name,
      phone,
      service,
      qty,
      message: msg,
      file: fileData || "",
      fileName: fileInput.files[0] ? fileInput.files[0].name : "",
      date: new Date().toLocaleString(),
      status: "new"
    };

    inquiries.push(newInquiry);
    await saveInquiriesDB();

    // Format WhatsApp redirect message
    const formattedText = `*Venkata Ranga Computer Embroidery Inquiry*
---------------------------------------
*Name:* ${name}
*Phone:* ${phone}
*Service:* ${service}
*Quantity:* ${qty}
*Message:* ${msg || "No extra comment"}
---------------------------------------
_Note: Saved inside admin inquiry log._`;

    const encodedText = encodeURIComponent(formattedText);
    const waUrl = `https://wa.me/91${settings.phone || '9394515050'}?text=${encodedText}`;
    
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;

    // Redirect to WhatsApp
    window.open(waUrl, "_blank");

    // Success styling and reset
    alert("Inquiry successfully saved! Redirecting to WhatsApp to send details...");
    document.getElementById("inquiry-form").reset();
    const fileDropzone = document.getElementById("file-dropzone");
    if (fileDropzone) {
      fileDropzone.querySelector("p").textContent = "Drag & drop design image file here, or click to upload";
      fileDropzone.classList.remove("file-selected");
    }
  };

  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    compressImage(file, 800, 800, 0.7).then((compressedDataUrl) => {
      saveInquiry(compressedDataUrl);
    }).catch(err => {
      console.error(err);
      saveInquiry(""); // fallback if compression fails
    });
  } else {
    saveInquiry("");
  }
}

// -------------------------------------------------------------
// ADMIN LOGIN SYSTEM
// -------------------------------------------------------------

function handleAdminLogin(e) {
  e.preventDefault();
  
  const passwordInput = document.getElementById("admin-password-input");
  const errorMsg = document.getElementById("admin-login-error");

  if (!passwordInput || !errorMsg) return;

  const inputPassword = passwordInput.value;
  settings = getDB("vr_settings") || {};

  if (inputPassword === settings.adminPassword) {
    sessionStorage.setItem("admin_logged_in", "true");
    document.getElementById("admin-login-modal").classList.remove("active");
    passwordInput.value = "";
    errorMsg.style.display = "none";
    showAdminDashboard();
  } else {
    errorMsg.textContent = "Incorrect password! Please try again.";
    errorMsg.style.display = "block";
    passwordInput.focus();
  }
}

function checkAdminSession() {
  if (sessionStorage.getItem("admin_logged_in") === "true") {
    // Show static admin indicator if logged in
    const adminLink = document.getElementById("admin-login-link");
    if (adminLink) {
      adminLink.innerHTML = `<i class="bi bi-shield-check text-gold"></i> Dashboard`;
    }
  }
}

function showAdminDashboard() {
  const container = document.getElementById("admin-dashboard-container");
  if (!container) return;

  container.classList.add("active");
  document.body.style.overflow = "hidden";

  // Trigger click on first tab (Overview) to load it
  document.querySelector('.admin-tab[data-tab="overview"]').click();
}

function handleAdminLogout() {
  if (confirm("Are you sure you want to log out from the dashboard?")) {
    sessionStorage.removeItem("admin_logged_in");
    document.getElementById("admin-dashboard-container").classList.remove("active");
    document.body.style.overflow = "auto";
    
    const adminLink = document.getElementById("admin-login-link");
    if (adminLink) {
      adminLink.innerHTML = `<i class="bi bi-person-lock"></i> Admin Panel`;
    }
    alert("Logged out successfully.");
  }
}

// -------------------------------------------------------------
// ADMIN SECTIONS CRUD LOGIC
// -------------------------------------------------------------

// 1. Overview Tab
function renderAdminOverview() {
  const statsInquiries = document.getElementById("stat-inquiries");
  const statsPhotos = document.getElementById("stat-photos");
  const statsServices = document.getElementById("stat-services");
  
  if (statsInquiries) statsInquiries.textContent = inquiries.length;
  if (statsPhotos) statsPhotos.textContent = gallery.length;
  if (statsServices) statsServices.textContent = services.length;

  // Render recent inquiries in overview
  const recentInqList = document.getElementById("admin-recent-inquiries");
  if (!recentInqList) return;

  recentInqList.innerHTML = "";

  if (inquiries.length === 0) {
    recentInqList.innerHTML = `<tr><td colspan="5" class="text-center text-gray-500 py-4">No customer inquiries found.</td></tr>`;
    return;
  }

  // Reverse list to show newest first, pick top 5
  const displayList = [...inquiries].reverse().slice(0, 5);

  displayList.forEach(inq => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${inq.date.split(',')[0]}</td>
      <td><strong>${inq.name}</strong><br><small>${inq.phone}</small></td>
      <td>${inq.service}</td>
      <td>${inq.qty} pcs</td>
      <td>
        <button class="btn btn-sm btn-gold-outline detail-btn" data-id="${inq.id}"><i class="bi bi-eye"></i></button>
      </td>
    `;
    
    row.querySelector(".detail-btn").addEventListener("click", () => {
      viewInquiryDetail(inq.id);
    });

    recentInqList.appendChild(row);
  });
}

// 2. Gallery Manager Tab
function renderAdminGallery() {
  const tableBody = document.getElementById("admin-gallery-table-body");
  if (!tableBody) return;

  tableBody.innerHTML = "";

  // Reset bulk delete state
  const bulkDeleteBtn = document.getElementById("admin-gallery-bulk-delete-btn");
  if (bulkDeleteBtn) bulkDeleteBtn.style.display = "none";
  const selectAllCheckbox = document.getElementById("admin-gallery-select-all");
  if (selectAllCheckbox) selectAllCheckbox.checked = false;

  if (gallery.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-gray-500 py-4">No gallery items found.</td></tr>`;
    return;
  }

  gallery.forEach((item, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td style="text-align: center; vertical-align: middle;">
        <input type="checkbox" class="gallery-row-checkbox" data-id="${item.id}" aria-label="Select row" />
      </td>
      <td><img src="${item.image}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; border: 1px solid var(--gold);" /></td>
      <td><strong>${item.title}</strong></td>
      <td><span class="badge-tag">${item.category}</span></td>
      <td><small>${item.description.substring(0, 50)}${item.description.length > 50 ? '...' : ''}</small></td>
      <td>
        <button class="btn btn-sm btn-danger delete-gallery-btn" data-id="${item.id}"><i class="bi bi-trash"></i> Delete</button>
      </td>
    `;

    row.querySelector(".gallery-row-checkbox").addEventListener("change", updateBulkDeleteButtonState);

    row.querySelector(".delete-gallery-btn").addEventListener("click", () => {
      deleteGalleryItem(item.id);
    });

    tableBody.appendChild(row);
  });
}

async function handleAdminAddGallery(e) {
  e.preventDefault();

  const title = document.getElementById("gallery-title-input").value.trim();
  const category = document.getElementById("gallery-category-input").value;
  const description = document.getElementById("gallery-desc-input").value.trim();
  const fileInput = document.getElementById("gallery-file-input");

  if (!title || !category || !description || fileInput.files.length === 0) {
    alert("Please fill out all fields and select one or more image files.");
    return;
  }

  const submitBtn = e.target.querySelector("button[type='submit']");
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<i class="bi bi-hourglass-split"></i> Compressing & Saving...`;

  try {
    for (let i = 0; i < fileInput.files.length; i++) {
      const file = fileInput.files[i];
      // Compress to max 800px width/height and 0.7 quality
      const compressedDataUrl = await compressImage(file, 800, 800, 0.7);
      
      const fileTitle = fileInput.files.length > 1 ? `${title} (${i + 1})` : title;
      
      const newPhoto = {
        id: "gallery-" + (Date.now() + i),
        title: fileTitle,
        category,
        description,
        image: compressedDataUrl,
        date: new Date().toISOString().split('T')[0]
      };

      gallery.push(newPhoto);
    }

    await saveGalleryDB();

    alert(`${fileInput.files.length} photo(s) successfully added to Gallery!`);
    document.getElementById("admin-add-gallery-form").reset();
    renderAdminGallery();
    renderHomepageGallery();
  } catch (err) {
    console.error(err);
    alert("An error occurred while uploading: " + err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

async function deleteGalleryItem(id) {
  if (confirm("Are you sure you want to delete this gallery photo? This cannot be undone.")) {
    gallery = gallery.filter(item => item.id !== id);
    await saveGalleryDB();
    renderAdminGallery();
    renderHomepageGallery();
  }
}

// 3. Service Manager Tab
function renderAdminServices() {
  const tableBody = document.getElementById("admin-services-table-body");
  if (!tableBody) return;

  tableBody.innerHTML = "";

  if (services.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-gray-500 py-4">No services found.</td></tr>`;
    return;
  }

  services.forEach(service => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><i class="bi ${service.icon || 'bi-cpu'}" style="font-size: 1.5rem; color: var(--gold);"></i></td>
      <td><strong>${service.name}</strong></td>
      <td><small>${service.description}</small></td>
      <td>
        <button class="btn btn-sm btn-danger delete-service-btn" data-id="${service.id}"><i class="bi bi-trash"></i> Delete</button>
      </td>
    `;

    row.querySelector(".delete-service-btn").addEventListener("click", () => {
      deleteService(service.id);
    });

    tableBody.appendChild(row);
  });
}

async function handleAdminAddService(e) {
  e.preventDefault();

  const name = document.getElementById("service-name-input").value.trim();
  const icon = document.getElementById("service-icon-input").value;
  const description = document.getElementById("service-desc-input").value.trim();

  if (!name || !description) {
    alert("Please fill out Name and Description.");
    return;
  }

  const newService = {
    id: "service-" + Date.now(),
    name,
    icon: icon || "bi-cpu",
    description
  };

  services.push(newService);
  await saveServicesDB();

  alert("Service successfully added!");
  document.getElementById("admin-add-service-form").reset();
  renderAdminServices();
  renderHomepageServices();
  populateInquiryServices();
}

async function deleteService(id) {
  if (confirm("Are you sure you want to delete this service? It will remove it from the homepage as well.")) {
    services = services.filter(item => item.id !== id);
    await saveServicesDB();
    renderAdminServices();
    renderHomepageServices();
    populateInquiryServices();
  }
}

// 4. Inquiries Tab
function renderAdminInquiries() {
  const tableBody = document.getElementById("admin-inquiries-table-body");
  if (!tableBody) return;

  tableBody.innerHTML = "";

  if (inquiries.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-gray-500 py-4">No customer inquiries recorded yet.</td></tr>`;
    return;
  }

  // Newest first
  const sorted = [...inquiries].reverse();

  sorted.forEach(inq => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${inq.date}</td>
      <td><strong>${inq.name}</strong></td>
      <td>${inq.phone}</td>
      <td>${inq.service}</td>
      <td>${inq.qty} pcs</td>
      <td class="text-nowrap">
        <button class="btn btn-sm btn-gold detail-btn" data-id="${inq.id}"><i class="bi bi-eye"></i> View</button>
        <button class="btn btn-sm btn-danger delete-inq-btn" data-id="${inq.id}"><i class="bi bi-trash"></i> Delete</button>
      </td>
    `;

    row.querySelector(".detail-btn").addEventListener("click", () => {
      viewInquiryDetail(inq.id);
    });

    row.querySelector(".delete-inq-btn").addEventListener("click", () => {
      deleteInquiry(inq.id);
    });

    tableBody.appendChild(row);
  });
}

async function deleteInquiry(id) {
  if (confirm("Are you sure you want to delete this inquiry record?")) {
    inquiries = inquiries.filter(item => item.id !== id);
    await saveInquiriesDB();
    renderAdminInquiries();
    renderAdminOverview();
  }
}

// View inquiry details in modal
function viewInquiryDetail(id) {
  const inq = inquiries.find(item => item.id === id);
  if (!inq) return;

  const detailModal = document.createElement("div");
  detailModal.className = "modal active";
  detailModal.id = "inquiry-detail-modal";
  
  let designFileHTML = `<p class="text-gray-500">No design file uploaded.</p>`;
  if (inq.file) {
    designFileHTML = `
      <div class="mt-2">
        <p class="mb-1 text-gold"><i class="bi bi-file-earmark-image"></i> File Name: <strong>${inq.fileName}</strong></p>
        <img src="${inq.file}" alt="Design File" class="inquiry-img-preview" />
        <br>
        <a href="${inq.file}" download="${inq.fileName || 'design-file.png'}" class="btn btn-sm btn-gold mt-2"><i class="bi bi-download"></i> Download Design File</a>
      </div>
    `;
  }

  detailModal.innerHTML = `
    <div class="modal-content admin-modal-width">
      <div class="modal-header">
        <h3>Customer Inquiry Details</h3>
        <button class="close-btn" id="close-detail-modal">&times;</button>
      </div>
      <div class="modal-body text-left">
        <div class="info-grid">
          <div class="info-item"><strong>Date:</strong> <span>${inq.date}</span></div>
          <div class="info-item"><strong>Customer Name:</strong> <span>${inq.name}</span></div>
          <div class="info-item"><strong>Phone Number:</strong> <span>${inq.phone}</span></div>
          <div class="info-item"><strong>Service Required:</strong> <span>${inq.service}</span></div>
          <div class="info-item"><strong>Quantity:</strong> <span>${inq.qty} items</span></div>
        </div>
        <div class="message-box mt-3">
          <strong>Customer Message:</strong>
          <p class="mt-1 font-italic bg-light p-2 rounded">${inq.message || "No message left."}</p>
        </div>
        <div class="design-file-box mt-3">
          <strong>Uploaded Design File:</strong>
          ${designFileHTML}
        </div>
      </div>
      <div class="modal-footer">
        <a href="https://wa.me/91${inq.phone}" target="_blank" class="btn btn-gold"><i class="bi bi-whatsapp"></i> Chat with Customer</a>
        <button class="btn btn-secondary" id="close-detail-btn">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(detailModal);
  
  // Close triggers
  const close = () => {
    detailModal.remove();
  };
  document.getElementById("close-detail-modal").onclick = close;
  document.getElementById("close-detail-btn").onclick = close;
}

// 5. Settings Tab
function renderAdminSettings() {
  const nameInput = document.getElementById("settings-bizname");
  const ownerInput = document.getElementById("settings-owner");
  const expInput = document.getElementById("settings-experience");
  const phoneInput = document.getElementById("settings-phone");
  const addrInput = document.getElementById("settings-address");
  const mapInput = document.getElementById("settings-map");
  const passInput = document.getElementById("settings-password");

  if (!nameInput) return;

  settings = getDB("vr_settings") || {};

  nameInput.value = settings.businessName || "";
  ownerInput.value = settings.ownerName || "";
  expInput.value = settings.experienceYears || "";
  phoneInput.value = settings.phone || "";
  addrInput.value = settings.address || "";
  mapInput.value = settings.googleMapsEmbed || "";
  passInput.value = settings.adminPassword || "";
}

async function handleAdminSaveSettings(e) {
  e.preventDefault();

  const businessName = document.getElementById("settings-bizname").value.trim();
  const ownerName = document.getElementById("settings-owner").value.trim();
  const experienceYears = document.getElementById("settings-experience").value.trim();
  const phone = document.getElementById("settings-phone").value.trim();
  const address = document.getElementById("settings-address").value.trim();
  const googleMapsEmbed = document.getElementById("settings-map").value.trim();
  const adminPassword = document.getElementById("settings-password").value.trim();

  if (!businessName || !ownerName || !phone || !address || !adminPassword) {
    alert("Please fill in all mandatory settings fields.");
    return;
  }

  const updatedSettings = {
    businessName,
    ownerName,
    experienceYears,
    phone,
    address,
    googleMapsEmbed,
    adminPassword
  };

  settings = updatedSettings;
  await saveSettingsDB();
  
  // Refresh settings global var and local UI
  initUI();
  alert("Business Settings successfully updated!");
}
