const { MongoClient, ObjectId } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/libraryDB';

if (!process.env.MONGODB_URI) {
    console.warn('No MONGODB_URI in env — using local MongoDB for development');
}

async function connectToDB() {
    const client = await MongoClient.connect(uri);
    const db = client.db('libraryDB');
    db.client = client;
    return db;
}

module.exports = { connectToDB, ObjectId };