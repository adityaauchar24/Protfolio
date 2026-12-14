import mongoose from "mongoose";

// Your working connection string
const mongoURI = "mongodb://aucharsujata_db_user:Portfolio2024%21@cluster0.ffacq4b.mongodb.net:27017/aditya-protfolio?retryWrites=true&w=majority&authSource=admin";

async function testConnection() {
  console.log("Testing MongoDB Atlas Connection...\n");
  console.log("Connection string (masked):", mongoURI.replace(/:(.*?)@/, ":****@"));
  
  try {
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000,
      family: 4
    });
    
    console.log("\n✅✅✅ CONNECTION SUCCESSFUL! ✅✅✅\n");
    console.log("📊 Database:", mongoose.connection.name);
    console.log("🏠 Host:", mongoose.connection.host);
    console.log("🔢 Port:", mongoose.connection.port);
    
    // Create a test collection to verify write access
    const db = mongoose.connection.db;
    const testCollection = db.collection("connection_test");
    
    const testDoc = {
      timestamp: new Date(),
      message: "Connection working perfectly!",
      test: true
    };
    
    await testCollection.insertOne(testDoc);
    console.log("\n✅ Write test: Document inserted successfully");
    
    const count = await testCollection.countDocuments();
    console.log(`📝 Test collection has ${count} document(s)`);
    
    await testCollection.deleteMany({});
    console.log("🗑️  Cleanup: Test documents removed");
    
    console.log("\n🎉 All tests passed! Your backend is ready to use.\n");
    
    await mongoose.disconnect();
    
  } catch (error) {
    console.error("\n❌ Connection Failed:", error.message);
    
    if (error.message.includes("bad auth")) {
      console.error("\n💡 Fix:");
      console.error("   1. Check username: aucharsujata_db_user");
      console.error("   2. Check password: Portfolio2024!");
      console.error("   3. Make sure special characters are encoded (%21 for !)");
    } else if (error.message.includes("ENOTFOUND")) {
      console.error("\n💡 Fix:");
      console.error("   1. Add 0.0.0.0/0 to IP whitelist in Atlas");
      console.error("   2. Wait 2 minutes for changes to apply");
    }
  }
}

testConnection();