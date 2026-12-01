const { getDbState } = require('../config/db');
const service = require('../services/categoryAdmin.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeMediaUrl } = require('../utils/media');

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ICON_RE = /^[a-z0-9-]{1,40}$/;

const asString = (value) => (typeof value === 'string' ? value : '');
const bodyOf = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});

const assertDb = () => {
  if (getDbState() !== 'connected') throw new ApiError(503, 'Database unavailable');
};

const send = (res, data, status = 200) => {
  res.set('Cache-Control', 'no-store');
  res.status(status).json({ success: true, data });
};

const text = (value, label, max, required) => {
  const s = asString(value).trim().replace(/\s+/g, ' ');
  if (required && !s) throw new ApiError(400, `${label} is required`);
  if (s.length > max) throw new ApiError(400, `${label} must be at most ${max} characters`);
  return s;
};

const bool = (value, label) => {
  if (typeof value !== 'boolean') throw new ApiError(400, `${label} must be true or false`);
  return value;
};

/** the editable fields that were sent, cleaned. `full` = create (name and description are required). */
const fieldsOf = (body, full) => {
  const out = {};
  const has = (k) => body[k] !== undefined;

  if (full || has('name')) out.name = text(body.name, 'Name', 60, true);
  if (full || has('description')) out.description = text(body.description, 'Description', 160, true);
  if (has('slug') && asString(body.slug).trim()) {
    const slug = asString(body.slug).trim().toLowerCase();
    if (!SLUG_RE.test(slug) || slug.length > 60) throw new ApiError(400, 'Web address can only have small letters, numbers and dashes');
    out.slug = slug;
  }
  if (has('icon')) {
    const icon = asString(body.icon).trim().toLowerCase() || 'sparkles';
    if (!ICON_RE.test(icon)) throw new ApiError(400, 'Invalid icon');
    out.icon = icon;
  }
  if (has('image')) {
    const image = asString(body.image).trim();
    if (image && !/^(https?:\/\/|\/)/i.test(image)) throw new ApiError(400, 'Image must be an uploaded file or a link');
    out.image = image ? normalizeMediaUrl(image) : '';
  }
  if (has('isActive')) out.isActive = bool(body.isActive, 'Visibility');
  if (has('onHome')) out.onHome = bool(body.onHome, 'Homepage');
  return out;
};

const slugParam = (req) => {
  const slug = asString(req.params.slug).toLowerCase();
  if (!SLUG_RE.test(slug)) throw new ApiError(404, 'Category not found');
  return slug;
};

const slugList = (value) => {
  if (!Array.isArray(value) || !value.length) throw new ApiError(400, 'Choose at least one category');
  if (value.length > 200) throw new ApiError(400, 'Too many categories');
  return value.map((s) => asString(s).toLowerCase()).filter((s) => SLUG_RE.test(s));
};

// GET /api/admin/categories
const listAll = asyncHandler(async (_req, res) => {
  assertDb();
  send(res, await service.list());
});

// GET /api/admin/categories/:slug
const details = asyncHandler(async (req, res) => {
  assertDb();
  send(res, { category: await service.get(slugParam(req)) });
});

// POST /api/admin/categories
const create = asyncHandler(async (req, res) => {
  assertDb();
  send(res, { category: await service.create(fieldsOf(bodyOf(req), true)) }, 201);
});

// PATCH /api/admin/categories/:slug
const update = asyncHandler(async (req, res) => {
  assertDb();
  const fields = fieldsOf(bodyOf(req), false);
  if (!Object.keys(fields).length) throw new ApiError(400, 'Nothing to update');
  send(res, { category: await service.update(slugParam(req), fields) });
});

// PATCH /api/admin/categories/reorder   { slugs: [...] }
const reorder = asyncHandler(async (req, res) => {
  assertDb();
  const count = await service.reorder(slugList(bodyOf(req).slugs));
  send(res, { count, name: 'Categories' });
});

// PATCH /api/admin/categories/bulk-status   { slugs: [...], isActive?: bool, onHome?: bool }
const bulkStatus = asyncHandler(async (req, res) => {
  assertDb();
  const body = bodyOf(req);
  const patch = {};
  if (body.isActive !== undefined) patch.isActive = bool(body.isActive, 'Visibility');
  if (body.onHome !== undefined) patch.onHome = bool(body.onHome, 'Homepage');
  if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update');
  const count = await service.bulkStatus(slugList(body.slugs), patch);
  send(res, { count });
});

// POST /api/admin/categories/sync   - create cards for categories that courses use but have no card yet
const sync = asyncHandler(async (_req, res) => {
  assertDb();
  const created = await service.syncFromCourses();
  send(res, { created: created.length, names: created.map((c) => c.name) });
});

// DELETE /api/admin/categories/:slug?moveTo=<slug>
const remove = asyncHandler(async (req, res) => {
  assertDb();
  const moveTo = asString(req.query.moveTo).toLowerCase();
  if (moveTo && !SLUG_RE.test(moveTo)) throw new ApiError(400, 'Invalid category to move the courses to');
  send(res, await service.remove(slugParam(req), moveTo));
});

module.exports = { listAll, details, create, update, reorder, bulkStatus, sync, remove };