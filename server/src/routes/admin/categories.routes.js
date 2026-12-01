const { Router } = require('express');
const controller = require('../../controllers/adminCategory.controller');

const router = Router();

// fixed paths first, so they are never read as a :slug
router.patch('/reorder', controller.reorder);
router.patch('/bulk-status', controller.bulkStatus);
router.post('/sync', controller.sync);

router.get('/', controller.listAll);
router.post('/', controller.create);
router.get('/:slug', controller.details);
router.patch('/:slug', controller.update);
router.delete('/:slug', controller.remove);

module.exports = router;