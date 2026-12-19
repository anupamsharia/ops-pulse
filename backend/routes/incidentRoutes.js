const express = require('express');
const router = express.Router();
const {
  getIncidents,
  createIncident,
  updateIncidentStatus,
  deleteIncident,
} = require('../controllers/incidentController');

router.get('/', getIncidents);
router.post('/', createIncident);
router.patch('/:id', updateIncidentStatus);
router.delete('/:id', deleteIncident);

module.exports = router;
