require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User, Farmer } = require('./connect/SchemaDb');

async function seed() {
    try {
        console.log('Seeding Database...');

        // Seed Customer
        const userEmail = 'user@gmail.com';
        const userPassword = 'user@1234';
        
        // Wait for connection to establish since SchemaDb.js handles connection asynchronously
        // but normally mongoose buffers commands until connection is ready.
        
        const userExists = await User.findOne({ email: userEmail });
        
        if (!userExists) {
            const hashedUserPassword = await bcrypt.hash(userPassword, 10);
            const user = new User({
                youAre: 'Customer',
                email: userEmail,
                password: hashedUserPassword,
                firstName: 'Demo',
                lastName: 'User',
                phoneNumber: '1234567890',
            });
            await user.save();
            console.log('User Seeded.');
        } else {
            console.log('User already exists.');
        }

        // Seed Farmer
        const farmerEmail = 'farmer@gmail.com';
        const farmerPassword = 'farmer@1234';
        const farmerExists = await Farmer.findOne({ email: farmerEmail });
        
        if (!farmerExists) {
            const hashedFarmerPassword = await bcrypt.hash(farmerPassword, 10);
            const farmer = new Farmer({
                youAre: 'Farmer',
                email: farmerEmail,
                password: hashedFarmerPassword,
                firstName: 'Demo',
                lastName: 'Farmer',
            });
            await farmer.save();
            console.log('Farmer Seeded.');
        } else {
            console.log('Farmer already exists.');
        }

        console.log('Seeding completed.');
        process.exit(0);
    } catch (err) {
        console.error('Error seeding DB:', err);
        process.exit(1);
    }
}

seed();
