// Default data seed for Venkata Ranga Computer Embroidery
const DEFAULT_SERVICES = [
  {
    id: "service-1",
    name: "Computer Embroidery",
    description: "High-precision computer embroidery using our advanced 12-needle machine. Perfect for complex patterns, custom details, and premium quality on all fabrics.",
    icon: "bi-cpu"
  },
  {
    id: "service-2",
    name: "Logo Embroidery",
    description: "Custom corporate and brand logo stitching with high thread counts. Get crisp outlines and vibrant thread colors to make your company brand stand out.",
    icon: "bi-patch-check"
  },
  {
    id: "service-3",
    name: "Uniform Embroidery",
    description: "Durable name and badge embroidery for schools, colleges, security, and industrial uniforms. Designed to withstand heavy washing and daily wear.",
    icon: "bi-person-badge"
  },
  {
    id: "service-4",
    name: "T-Shirt Embroidery",
    description: "Premium chest and sleeve embroidery on cotton and polyester t-shirts. Ideal for club merchandise, promotions, and custom fashion apparel.",
    icon: "bi-tags"
  },
  {
    id: "service-5",
    name: "Cap Embroidery",
    description: "Expert embroidery on baseball caps, beanies, and hats. High-precision alignment ensures your logo fits perfectly on curved headwear.",
    icon: "bi-capsule-open"
  },
  {
    id: "service-6",
    name: "Saree Embroidery",
    description: "Elegant, traditional, and heavy designer computer embroidery for bridal sarees, borders, and blouses. Handcrafted neat finishing with gold zari threads.",
    icon: "bi-flower1"
  },
  {
    id: "service-7",
    name: "Dress Embroidery",
    description: "Exquisite neckline, sleeve, and border computer embroidery on kurtis, salwar suits, and western dresses. Adds a touch of traditional luxury to any outfit.",
    icon: "bi-gem"
  },
  {
    id: "service-8",
    name: "Custom Embroidery Designs",
    description: "Bring your own design file (DST, PES, etc.) or sketch! We digitize and embroider it with precise finishing on your custom fabric.",
    icon: "bi-brush"
  },
  {
    id: "service-9",
    name: "Bulk Orders",
    description: "Equipped with high-speed multi-needle computer machinery to handle bulk commercial orders quickly without compromising on stitching quality.",
    icon: "bi-grid-3x3-gap"
  }
];

const DEFAULT_GALLERY = [
  {
    id: "gallery-1",
    title: "Bridal Blouse Gold Embroidery",
    description: "Intricate gold zari computer embroidery on bridal silk blouse featuring elegant floral and peacock motifs.",
    category: "bridal",
    image: "images/gallery-bridal.png",
    date: "2026-05-20"
  },
  {
    id: "gallery-2",
    title: "Corporate Logo Embroidery",
    description: "Clean, high-density corporate logo stitched on navy blue uniform polo shirts for a premium professional look.",
    category: "corporate",
    image: "images/gallery-logo.png",
    date: "2026-05-22"
  },
  {
    id: "gallery-3",
    title: "Sports Cap Crest Embroidery",
    description: "Detailed custom gold insignia embroidery on a premium white sports cap.",
    category: "caps",
    image: "images/gallery-cap.png",
    date: "2026-05-25"
  },
  {
    id: "gallery-4",
    title: "Traditional Peacock Motif",
    description: "Stunning peacock design computer embroidery utilizing gold, green, and blue thread detailing on soft white fabric.",
    category: "custom",
    image: "images/gallery-peacock.png",
    date: "2026-05-28"
  }
];

const DEFAULT_TESTIMONIALS = [
  {
    id: "test-1",
    name: "K. Padmaja",
    role: "Bridal Customer",
    rating: 5,
    comment: "Sailaja garu designed the computer embroidery for my daughter's wedding blouse. The finishing is exceptionally neat, and the gold threadwork looks just like hand embroidery! Excellent work.",
    date: "2026-05-15"
  },
  {
    id: "test-2",
    name: "Ramanjaneyulu Reddy",
    role: "School Administrator",
    rating: 5,
    comment: "We ordered bulk uniform logo embroidery for 400 school shirts. Venkata Ranga Embroidery delivered the order 2 days ahead of schedule, and every single shirt had clean, uniform stitching. Highly recommended!",
    date: "2026-05-10"
  },
  {
    id: "test-3",
    name: "Sireesha",
    role: "Fashion Designer",
    rating: 5,
    comment: "I regularly outsource my designer saree and blouse embroidery orders here. Their SGK 12-needle machine gives amazing detail on intricate patterns. Very professional finishing.",
    date: "2026-05-29"
  }
];

const DEFAULT_SETTINGS = {
  businessName: "Venkata Ranga Computer Embroidery",
  ownerName: "D. Sailaja",
  experienceYears: "6",
  phone: "9394515050",
  email: "venkatarangacomputerembroidery@gmail.com",
  address: "Opposite Vijaya Theatre, Markapur, Andhra Pradesh, India",
  googleMapsEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3858.9493635748834!2d79.26620579999999!3d15.7272895!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bb5c381cbbbbbbb%3A0x1234567890abcdef!2sVijaya%20Theatre%2C%20Markapur!5e0!3m2!1sen!2sin!4v1717400000000!5m2!1sen!2sin",
  adminPassword: "admin123"
};

// Initial database seeding logic
function initDatabase() {
  if (!localStorage.getItem("vr_services")) {
    localStorage.setItem("vr_services", JSON.stringify(DEFAULT_SERVICES));
  }
  if (!localStorage.getItem("vr_gallery")) {
    localStorage.setItem("vr_gallery", JSON.stringify(DEFAULT_GALLERY));
  }
  if (!localStorage.getItem("vr_testimonials")) {
    localStorage.setItem("vr_testimonials", JSON.stringify(DEFAULT_TESTIMONIALS));
  }
  if (!localStorage.getItem("vr_settings")) {
    localStorage.setItem("vr_settings", JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem("vr_inquiries")) {
    localStorage.setItem("vr_inquiries", JSON.stringify([]));
  }
}

// Call immediately to seed data
initDatabase();
