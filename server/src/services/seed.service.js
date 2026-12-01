const { seedCategories, seedCategoriesIfEmpty } = require('./category.service');
const { syncFromCourses } = require('./categoryAdmin.service');
const { seedCoupons, seedCouponsIfEmpty } = require('./coupon.service');
const { seedCourses, seedCoursesIfNeeded } = require('./course.service');
const { seedFeatures, seedFeaturesIfEmpty } = require('./feature.service');

// One place that seeds every collection. Add new seeders here as sections are built.
const seedAll = async () => ({
  features: await seedFeatures(),
  categories: await seedCategories(),
  courses: await seedCourses(),
  coupons: await seedCoupons(),
  syncedCategories: (await syncFromCourses()).length,
});

const seedAllIfEmpty = async () => ({
  features: await seedFeaturesIfEmpty(),
  categories: await seedCategoriesIfEmpty(),
  // also upgrades older courses with the newer fields (see course.service.js)
  courses: await seedCoursesIfNeeded(),
  coupons: await seedCouponsIfEmpty(),
  // every category a course uses gets a card too (filter chips on the Courses page)
  syncedCategories: (await syncFromCourses()).length,
});

module.exports = { seedAll, seedAllIfEmpty };