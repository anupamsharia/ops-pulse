const mongoose = require('mongoose');
const Incident = require('../models/Incident');

// GET /api/incidents (with optional status & severity filters)
exports.getIncidents = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.severity && req.query.severity !== 'All') {
      filter.severity = req.query.severity;
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.status(200).json(incidents);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch incidents', error: error.message });
  }
};

// POST /api/incidents
exports.createIncident = async (req, res) => {
  try {
    const { title, service, severity, description } = req.body;
    if (!title || !service) {
      return res.status(400).json({ message: 'Title and service are required' });
    }

    const incident = await Incident.create({
      title,
      service,
      severity,
      description,
      history: [{ status: 'Open', note: 'Incident logged', timestamp: new Date() }],
    });
    res.status(201).json(incident);
  } catch (error) {
    res.status(400).json({ message: 'Invalid incident data', error: error.message });
  }
};

// PATCH /api/incidents/:id
exports.updateIncidentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, resolutionNote } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const validStatuses = ['Open', 'Investigating', 'Resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const updateData = { status };
    if (status === 'Resolved') {
      updateData.resolvedAt = new Date();
      if (resolutionNote !== undefined) {
        updateData.resolutionNote = resolutionNote.trim();
      }
    } else {
      updateData.resolvedAt = null;
    }

    const historyNote =
      status === 'Resolved' && resolutionNote
        ? `Resolved — ${resolutionNote.trim()}`
        : `Status changed to ${status}`;

    const updated = await Incident.findByIdAndUpdate(
      id,
      {
        $set: updateData,
        $push: {
          history: { status, note: historyNote, timestamp: new Date() },
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update incident', error: error.message });
  }
};

// DELETE /api/incidents/:id
exports.deleteIncident = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const deleted = await Incident.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    res.status(200).json({ message: 'Incident deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete incident', error: error.message });
  }
};
