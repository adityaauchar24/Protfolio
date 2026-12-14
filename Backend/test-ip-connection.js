import mongoose from "mongoose";

// Get the actual IP addresses of your MongoDB Atlas cluster
// These are the IPs for cluster0.ffacq4b.mongodb.net
const nodeIPs = [
  "52.52.100.249",
  "52.52.100.250", 
  "52.52.100.251"
];

// Connection string using direct IP addresses (bypasses DNS)
const directIPConnection = `mongodb://aucharsujata_db_user:Portfolio2024%21@${nodeIPs[0]}:27017,${nodeIPs[1]}:27017,${nodeIPs[2]}:27017/aditya-protfolio?replicaSet=atlas-abcd12&retryWrites=true&w=majority&authSource=admin`;

async function testDirectConnection() {
  console.log("Testing connection using direct IP addresses...\n");
  
  try {
    await mongoose.connect(directIPConnection, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      family: 4
    });
    
    console.log("✅✅✅ CONNECTION SUCCESSFUL! ✅✅✅\n");
    console.log("Database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);
    
    await mongoose.disconnect();
    console.log("\n✅ Connection closed");
    
  } catch (error) {
    console.error("❌ Failed:", error.message);
    console.log("\n💡 This means the issue is not DNS but network/firewall");
  }
}

testDirectConnection();
