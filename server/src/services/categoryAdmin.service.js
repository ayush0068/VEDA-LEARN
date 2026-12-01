const Category = require('../models/Category');
const Course = require('../models/Course');
const { COURSE_CATEGORIES } = require('../config/courseOptions');
const ApiError = require('../utils/ApiError');
const { removeUploadedFile } = require('../utils/media');

const prettify = (slug) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

// look of the built-in course categories when a card is created for them automatically
const KNOWN_ICONS = {
  'sanatan-lifestyle': 'flower',
  'vedic-astrology': 'orbit',
  'vastu-shastra': 'house',
  'bhagavad-gita': 'book-open',
  'mantra-science-healing': 'om',
  'yoga-meditation': 'meditation',
  'ancient-texts': 'scroll-text',
  'lifestyle-wellbeing': 'sprout',
};

/** how many courses (all / visible on the website) use each category slug */
const countsBySlug = async () => {
  const rows = await Course.aggregate([
    { $group: { _id: '$category', total: { $sum: 1 }, live: { $sum: { $cond: [{ $ne: ['$isActive', false] }, 1, 0] } } } },
  ]);
  return new Map(rows.map((r) => [r._id, { total: r.total, live: r.live }]));
};

/** Courses may use a category that has no card yet (older data). Create the missing ones - hidden from the homepage until the admin decides. */
const syncFromCourses = async () => {
  const used = (await Course.distinct('category')).filter(Boolean);
  const known = new Set((await Category.find({ slug: { $in: used } }).select('slug').lean()).map((c) => c.slug));
  const missing = used.filter((s) => !known.has(s));
  if (!missing.length) return [];

  let order = await nextOrder();
  const created = [];
  for (const slug of missing) {
    const name = (COURSE_CATEGORIES.find((c) => c.value === slug)?.label || prettify(slug)).slice(0, 60);
    created.push(await Category.create({ slug, name, description: `Courses in ${name}`.slice(0, 160), icon: KNOWN_ICONS[slug] || 'sparkles', order: order++, isActive: true, onHome: false }));
  }
  return created;
};

const nextOrder = async () => {
  const last = await Category.findOne({}).sort({ order: -1 }).select('order').lean();
  return last ? (last.order || 0) + 1 : 1;
};

const shape = (doc, counts) => {
  const c = counts.get(doc.slug) || { total: 0, live: 0 };
  return {
    slug: doc.slug,
    name: doc.name,
    description: doc.description,
    image: doc.image || '',
    icon: doc.icon || 'sparkles',
    order: doc.order || 0,
    isActive: doc.isActive !== false,
    onHome: doc.onHome !== false,
    courseCount: c.total,
    liveCourseCount: c.live,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
};

const list = async () => {
  await syncFromCourses();
  const [docs, counts] = await Promise.all([Category.find({}).sort({ order: 1, createdAt: 1 }).lean(), countsBySlug()]);
  const categories = docs.map((d) => shape(d, counts));
  const stats = {
    total: categories.length,
    active: categories.filter((c) => c.isActive).length,
    hidden: categories.filter((c) => !c.isActive).length,
    onHome: categories.filter((c) => c.isActive && c.onHome).length,
    empty: categories.filter((c) => c.courseCount === 0).length,
    courses: categories.reduce((n, c) => n + c.courseCount, 0),
  };
  return { categories, stats };
};

const get = async (slug) => {
  const doc = await Category.findOne({ slug }).lean();
  if (!doc) throw new ApiError(404, 'Category not found');
  return shape(doc, await countsBySlug());
};

const create = async (fields) => {
  const slug = fields.slug || slugify(fields.name);
  if (!slug) throw new ApiError(400, 'Name must have letters or numbers');
  if (await Category.exists({ slug })) throw new ApiError(409, 'A category with this web address already exists');
  const doc = await Category.create({ ...fields, slug, order: await nextOrder() });
  return get(doc.slug);
};

const update = async (slug, fields) => {
  const doc = await Category.findOne({ slug });
  if (!doc) throw new ApiError(404, 'Category not found');

  const oldImage = doc.image;
  const newSlug = fields.slug && fields.slug !== slug ? fields.slug : null;
  if (newSlug && (await Category.exists({ slug: newSlug }))) throw new ApiError(409, 'A category with this web address already exists');

  Object.assign(doc, fields);
  if (newSlug) doc.slug = newSlug;
  await doc.save();

  // courses point to a category by its slug: keep them attached when the slug changes
  if (newSlug) await Course.updateMany({ category: slug }, { $set: { category: newSlug } });
  if (fields.image !== undefined && oldImage && oldImage !== doc.image) await removeUploadedFile(oldImage);
  return get(doc.slug);
};

/** slugs in the new order, e.g. ['b','a','c']. Slugs that are not listed keep their relative order after the listed ones. */
const reorder = async (slugs) => {
  const all = await Category.find({}).sort({ order: 1, createdAt: 1 }).select('slug').lean();
  const existing = new Set(all.map((c) => c.slug));
  const wanted = [...new Set(slugs)].filter((s) => existing.has(s));
  const rest = all.map((c) => c.slug).filter((s) => !wanted.includes(s));
  const final = [...wanted, ...rest];
  await Category.bulkWrite(final.map((slug, i) => ({ updateOne: { filter: { slug }, update: { $set: { order: i + 1 } } } })));
  return final.length;
};

const bulkStatus = async (slugs, patch) => {
  const res = await Category.updateMany({ slug: { $in: slugs } }, { $set: patch });
  return res.modifiedCount ?? res.nModified ?? 0;
};

/** Delete. A category that still has courses can only go when they are moved to another category (moveTo). */
const remove = async (slug, moveTo) => {
  const doc = await Category.findOne({ slug });
  if (!doc) throw new ApiError(404, 'Category not found');

  const used = await Course.countDocuments({ category: slug });
  let moved = 0;
  if (used > 0) {
    if (!moveTo) throw new ApiError(409, `${used} course${used === 1 ? '' : 's'} still use this category. Choose where to move them first.`);
    if (moveTo === slug) throw new ApiError(400, 'Choose a different category to move the courses to');
    if (!(await Category.exists({ slug: moveTo }))) throw new ApiError(400, 'The category to move the courses to was not found');
    const res = await Course.updateMany({ category: slug }, { $set: { category: moveTo } });
    moved = res.modifiedCount ?? res.nModified ?? used;
  }
  await Category.deleteOne({ slug });
  if (doc.image) await removeUploadedFile(doc.image);
  return { name: doc.name, moved, movedTo: moved ? moveTo : '' };
};

module.exports = { slugify, prettify, list, get, create, update, reorder, bulkStatus, remove, syncFromCourses };