const { CATEGORY_SEEDS } = require('../data/categories.seed');
const Category = require('../models/Category');
const Course = require('../models/Course');

// Insert any missing seed items. Existing documents (e.g. edited later via admin) are never overwritten.
const seedCategories = async () => {
  const result = await Category.bulkWrite(
    CATEGORY_SEEDS.map((item) => ({
      updateOne: {
        filter: { slug: item.slug },
        update: { $setOnInsert: { ...item, isActive: true } },
        upsert: true,
      },
    })),
  );
  return result.upsertedCount;
};

const seedCategoriesIfEmpty = async () => {
  if ((await Category.estimatedDocumentCount()) > 0) return 0;
  return seedCategories();
};

// Public list. courseCount = live (visible) courses in the category; onHome says if the homepage section shows it.
const getActiveCategories = async () => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1 }).select('slug name description image icon order onHome -_id').lean(),
    Course.aggregate([{ $match: { isActive: { $ne: false } } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const byCategory = new Map(counts.map((c) => [c._id, c.n]));
  return categories.map((c) => ({ ...c, onHome: c.onHome !== false, courseCount: byCategory.get(c.slug) || 0 }));
};

module.exports = { seedCategories, seedCategoriesIfEmpty, getActiveCategories };