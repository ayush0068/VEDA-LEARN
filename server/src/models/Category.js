const mongoose = require('mongoose');

/**
 * Course categories shown on the homepage ("Explore Our Course Categories").
 * Courses reference a category by its slug. The admin panel (Categories) manages these; this collection is the single
 * source of truth for the homepage cards, the Courses-page filter chips and the course form's category list.
 */
const categorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, required: true, trim: true, maxlength: 160 },
    // Card image: a path inside client/public (e.g. /images/categories/vastu-shastra.jpg) or a full URL
    image: { type: String, default: '', trim: true },
    // lucide icon key used as fallback when the image is missing
    icon: { type: String, default: 'sparkles', trim: true },
    order: { type: Number, default: 0, index: true },
    // isActive = visible on the website at all; onHome = also shown in the homepage "Explore Our Course Categories" section
    isActive: { type: Boolean, default: true },
    onHome: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.models.Category || mongoose.model('Category', categorySchema);