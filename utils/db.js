const { MongoClient, ObjectId } = require('mongodb');

process.env.MONGODB_URI = 'mongodb://anguschow6190:TT03vLhW4bgr6rvpZWuQhxL2F6HdxPN4SxflWIxvDinQeXqvESrOCqK7lNZFDGDVXcjvOgHM7vAeACDbOyMrqA==@anguschow6190.mongo.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@anguschow6190@';

if (!process.env.MONGODB_URI) {
    // throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
    process.env.MONGODB_URI = 'mongodb://localhost:27017';
}

// Connect to MongoDB
async function connectToDB() {
    const client = await MongoClient.connect(process.env.MONGODB_URI);
    const db = client.db('libraryDB');
    db.client = client;
    return db;
}

module.exports = { connectToDB, ObjectId };