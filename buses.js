const express = require("express")
const router = express.Router()
const Bus = require("../models/bus")

// GET all buses
router.get("/", async (req, res) => {
    const buses = await Bus.find()
    res.json(buses)
})

// ADD BUS
router.post("/", async (req, res) => {
    const bus = new Bus(req.body)
    await bus.save()
    res.json(bus)
})

module.exports = router

// GENERATE MULTIPLE BUSES
router.post("/generate", async (req, res) => {

  const buses = []

  for (let i = 1; i <= 15; i++) {

    buses.push({
      busNumber: "BUS-" + (100 + i),
      route: "Route " + i,
      latitude: 21.1458 + (Math.random() * 0.01),
      longitude: 79.0882 + (Math.random() * 0.01),
      occupancy: Math.floor(Math.random() * 80)
    })

  }

  await Bus.insertMany(buses)

  res.json({
    message: "Buses generated successfully",
    count: buses.length
  })

})