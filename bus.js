const mongoose = require("mongoose")

const BusSchema = new mongoose.Schema({

busNumber:String,

route:String,

destination:String,

location:{
  lat:Number,
  lng:Number
},

occupancy:Number,

crowdLevel:String,

status:String

})

module.exports = mongoose.model("Bus",BusSchema)