const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const { Server } = require("socket.io")
const busRoutes = require("./routes/buses")

const app = express()

app.use(cors())
app.use(express.json())

// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/smart_transport")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err))

// routes
app.use("/buses", busRoutes)

// BUS MOVEMENT SIMULATION

const Bus = require("./models/bus")

setInterval(async () => {

  const buses = await Bus.find()

  for (let bus of buses) {

    bus.latitude += (Math.random() - 0.5) * 0.001
    bus.longitude += (Math.random() - 0.5) * 0.001

    bus.occupancy = Math.floor(Math.random() * 80)

    await bus.save()
  }

  console.log("Bus locations updated")

}, 5000)

const PORT = 5000

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
})