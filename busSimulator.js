const Bus = require("../models/bus")

function startSimulation(io){

setInterval(async()=>{

const buses = await Bus.find()

buses.forEach(async(bus)=>{

bus.location.lat += (Math.random()-0.5)*0.001
bus.location.lng += (Math.random()-0.5)*0.001

bus.occupancy = Math.floor(Math.random()*100)

if(bus.occupancy < 40)
bus.crowdLevel="Green"
else if(bus.occupancy < 70)
bus.crowdLevel="Yellow"
else
bus.crowdLevel="Red"

await bus.save()

io.emit("busUpdate",bus)

})

},4000)

}

module.exports = startSimulation