require('dotenv').config();
const express = require('express')
const cors = require('cors')
const body_parser = require('body-parser')
const JWT_SECRET = process.env.JWT_SECRET || 'secretkey';
if (!process.env.JWT_SECRET) console.warn('⚠️ Warning: JWT_SECRET not set. Using default secret - set JWT_SECRET in .env for production.');
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const { UserAuth } = require('./middleWare/UserAuth')
const { Farmer, Product, User } = require('./connect/SchemaDb');
const { default: mongoose } = require('mongoose');
const blogRoutes = require('./routes/blogRoutes');
const { createOrder, verifyPayment, getPaymentStatus } = require('./controllers/PaymentController');

const app = express()
app.use(express.json())
app.use(body_parser.json())
app.use(cors())

app.use('/blogs', blogRoutes);

// Chatbot proxy (server-side) — forwards user messages to Google Generative AI using the server-side key
app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GOOGLE_API_KEY || process.env.VITE_GOOGLE_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Google API key not configured on server' });
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });
    try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
        const generationConfig = {
            temperature: 1,
            topP: 0.95,
            topK: 64,
            maxOutputTokens: 1024,
            responseMimeType: 'text/plain',
        };
        const chatSession = model.startChat({ generationConfig, history: [{ role: 'user', parts: [{ text: message }] }] });
        const result = await chatSession.sendMessage(message);
        const text = result.response && result.response.text ? result.response.text() : String(result);
        res.json({ text });
    } catch (err) {
        console.error('Chat proxy error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Chatbot health check — performs a lightweight request to validate the server-side Google API key
app.get('/api/chat/health', async (req, res) => {
    const apiKey = process.env.GOOGLE_API_KEY || process.env.VITE_GOOGLE_API_KEY;
    if (!apiKey) return res.status(500).json({ ok: false, error: 'Google API key not configured on server' });
    try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
        const chatSession = model.startChat({ generationConfig: { maxOutputTokens: 32 }, history: [{ role: 'user', parts: [{ text: 'health check' }] }] });
        const result = await chatSession.sendMessage('Hello');
        const text = result.response && result.response.text ? result.response.text() : '';
        res.json({ ok: true, example: text.slice(0, 200) });
    } catch (err) {
        console.error('Chat health error:', err);
        // Return structured error details when available
        const details = err && err.errorDetails ? err.errorDetails : (err && err.message) || String(err);
        res.status(500).json({ ok: false, error: details });
    }
});

app.post('/sign',async(req,resp,next)=>{
    try{
        const {
            email, 
            password,
            firstName,
            lastName,
            farmName,
            expenditure,
            income,
            profit,
            loss,
            farmLocation,
        } = req.body;
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await Farmer.findOne({ email });
        if (user) {
            resp.status(400).json({ error: 'Username already exists' });
            return;
        }
        const newUser = new Farmer({ 
            youAre: "Farmer",
            email: email,
            password: hashedPassword,
            firstName: firstName,
            lastName: lastName,
            farmName: farmName,
            // orderHistory: ,
            expenditure: expenditure,
            income: income,
            profit: profit,
            loss: loss,
            farmLocation: farmLocation
        });
        await newUser.save();
        const token = jwt.sign({ farmerId: newUser._id }, JWT_SECRET);
        resp.json({ 
            message: 'User registered successfully',
            token: token,
            farmerId: newUser._id
        });
    }catch(err){
        resp.status(500).json({ error: 'Failed to register user',err });
        console.log(err);
    }
})
//USER-SIGNUP-----
app.post('/signUpUSER',async(req,resp,next)=>{
    try{
        const {
            username, 
            password,
            firstName,
            lastName,
            phoneNumber,
            address
        } = req.body;
        // console.log(address)
        
        const hashedPassword = await bcrypt.hash(password, 10);
        // console.log(hashedPassword)
        const user = await User.findOne({ email: username });
        if (user) {
            resp.status(400).json({ error: 'Username already exists' });
            // alert("Email already Exists!")
            console.log("User Already present")
            return;
        }
        // console.log(user)
        const newUser = new User({ 
            youAre: "Customer",
            email: username,
            password: hashedPassword,
            firstName: firstName,
            lastName: lastName,
            phoneNumber: phoneNumber,
            address: address
        });
        // console.log(newUser)
        await newUser.save();
        const token = jwt.sign({ UserId: newUser._id }, JWT_SECRET);
        // console.log(newUser._id)
        resp.json({ 
            message: 'User registered successfully',
            token: token,
            UserId: newUser._id
        });
    }catch(err){
        resp.status(500).json({ error: 'Failed to register user',err });
        console.log(err);
    }
})
// app.get('/getUSERS', async (req,resp)=>{
//     try{
//         const user = await User.findOne({})
//     }
// })
app.post('/login', async (req, resp) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return resp.status(400).json({ msg: "Email and password are required" });
        }

        const user = await Farmer.findOne({ email });
        if (!user) {
            return resp.status(400).json({ error: 'Invalid email or password' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (isPasswordValid) {
            const token = jwt.sign({ email, userId: user._id }, JWT_SECRET, { expiresIn: '1h' }); // Token with 1-hour expiration
            return resp.json({ message: 'Login successful', token });
        } else {
            return resp.status(400).json({ error: 'Invalid email or password' });
        }
    } catch (err) {
        console.error("Error during login", err);
        return resp.status(500).json({
            msg: "Error occurred",
            error: err.message,
        });
    }
});
//USER-LOGIN
app.post('/loginUSER', async (req, resp) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return resp.status(400).json({ msg: "Email and password are required" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return resp.status(400).json({ error: 'Invalid email or password' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (isPasswordValid) {
            const token = jwt.sign({ email, userId: user._id }, JWT_SECRET, { expiresIn: '1h' }); // Token with 1-hour expiration
            return resp.json({ message: 'Login successful', token });
        } else {
            return resp.status(400).json({ error: 'Invalid email or password' });
        }
    } catch (err) {
        console.error("Error during login", err);
        return resp.status(500).json({
            msg: "Error occurred",
            error: err.message,
        });
    }
});
// market_place ALL_PRODUCTS ARRAY AND ALL_FARMER 
app.get('/market_product', async(req,resp)=>{
    try{
        const farm = await Farmer.find()

        // Attach farmerId to every product so the frontend always has it
        const products = farm.flatMap(farmer =>
            (farmer.productSell || []).map(product => ({
                ...product.toObject(),
                farmerId: farmer._id.toString(), // always set, even for old products
            }))
        );

        if(products && farm){
            resp.status(200).json({
                farmerData: farm,
                data: products,
                msg: "Successfully Fetched"
            })
        } else {
            resp.status(404).json({ msg: "No products found" })
        }
    }catch(err){
        console.log("Error", err)
        resp.status(500).json({
            msg: err.message
        })
    }
})
// FARMER-CURRENT-DATA
app.get('/currentFarmerData', async(req,resp)=>{
    try{
        const farmerID = req.query.FarmerID
        // console.log("f: ",farmerID)
        if(!farmerID){
            resp.status(300).json({
                msg: "farmerID not present"
            })
        }else{
            const farm = await Farmer.findById(farmerID)
            // console.log(farm)
            if(!farm){
                resp.status(404).json({
                    msg: "No Farmer found"
                })
            }
            if( farm){
                resp.status(200).json({
                    farmerData: farm,
                    msg: "Successfully Fetched"
                })
            }
        }
    }catch(err){
        console.log("Error")
        resp.status(500).json({
            msg: err.message
        })
    }
})
// FARMER-CURRENT-DATA
app.get('/currentFarmerDataPosts', async(req,resp)=>{
    try{
        const farmerID = req.query.FarmerID
        // console.log("f: ",farmerID)
        if(!farmerID){
            resp.status(300).json({
                msg: "farmerID not present"
            })
        }else{
            const farm = await Farmer.findById(farmerID).populate('Blog')
            // console.log(farm)
            if(!farm){
                resp.status(404).json({
                    msg: "No Farmer found"
                })
            }
            if( farm){
                resp.status(200).json({
                    farmerData: farm,
                    Blog: farm.Blog,
                    msg: "Successfully Fetched"
                })
            }
        }
    }catch(err){
        console.log("Error")
        resp.status(500).json({
            msg: err.message
        })
    }
})
// USER-CURRENT-DATA
app.get('/currentUserData', async(req,resp)=>{
    try{
        const userID = req.query.userId
        if(!userID){
            resp.status(300).json({
                msg: "UserID not present"
            })
        }else{
            const user = await User.findById(userID)
            if(!user){
                resp.status(404).json({
                    msg: "No Farmer found"
                })
            }
            // console.log("USER: ", user)
            if(user){
                resp.status(200).json({
                    userData: user,
                    msg: "Successfully Fetched"
                })
            }
        }
    }catch(err){
        console.log("Error")
        resp.status(500).json({
            msg: err.message
        })
    }
})
// orderDataFarmer
app.get('/currentUserDataOrder', async (req, res) => {
    try {
        const userID = req.query.farmerId;
        const orderID = req.query.orderId;

        if (!userID) {
            return res.status(400).json({ msg: "UserID not present" });
        }

        const user = await Farmer.findById(userID);
        if (!user) {
            return res.status(404).json({ msg: "No user found" });
        }
        // console.log("Farmer: ",user)

        // Convert orderID to an ObjectId to compare with user.myOrder._id
        const orderObjectId = new mongoose.Types.ObjectId(orderID);

        // Find the order within the user's myOrder array
        const order = user.order.find(order => order._id.equals(orderObjectId));
        if (!order) {
            console.log("Not FOund Order")
            return res.status(404).json({ msg: "Order not found" });
        }

        // Return the found order as the response
        res.status(200).json({
            ProductData: order,
            msg: "Successfully Fetched"
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({ msg: err.message });
    }
});
// MyOrderDataUSER
app.get('/currentUserUserDataOrder', async (req, res) => {
    try {
        const userID = req.query.farmerId;
        const orderID = req.query.orderId;

        if (!userID) {
            return res.status(400).json({ msg: "UserID not present" });
        }

        const user = await User.findById(userID);
        if (!user) {
            return res.status(404).json({ msg: "No user found" });
        }
        // console.log("Farmer: ",user)

        // Convert orderID to an ObjectId to compare with user.myOrder._id
        const orderObjectId = new mongoose.Types.ObjectId(orderID);

        // Find the order within the user's myOrder array
        const order = user.myOrder.find(order => order._id.equals(orderObjectId));
        if (!order) {
            console.log("Not FOund Order")
            return res.status(404).json({ msg: "Order not found" });
        }

        // Return the found order as the response
        res.status(200).json({
            ProductData: order,
            msg: "Successfully Fetched"
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({ msg: err.message });
    }
});

// PRODUCT-ADD & SEE MY PREVIOUS PRODUCT POSTS---
// PRODUCT-ADD & SEE MY PREVIOUS PRODUCT POSTS---
app.post('/updateProduct/:farmerId', async(req,resp)=>{
    try{
        const {farmerId} = req.params
        const {
            title, 
            description, 
            rate, 
            imageURL, 
            quantity,
            farmLocation
        } = req.body

        const newProduct = {
            farmerId,
            title,
            description,
            rate,
            imageURL,
            quantity,
            farmLocation
        };
        const updatedFarmer = await Farmer.findByIdAndUpdate(
            farmerId,
            { $push: { productSell: newProduct } },
            { new: true }
        );
        if (!updatedFarmer) {
            return resp.status(404).json({ msg: "Farmer not found" });
        }
        resp.status(201).json({ msg: "Product added successfully", updatedFarmer });
    }catch(err){
        resp.status(400).json({
            msg: "Error Message",
            error: err.message
        })
    }
})
// DELETE MY PRODUCT
app.delete('/deleteMyProduct', async (req, resp) => {
    const FarmerId = req.query.farmerId;
    const ProductId = req.query.productId;

    console.log("F:", FarmerId);
    console.log("P:", ProductId);

    // Validate IDs
    if (!mongoose.Types.ObjectId.isValid(FarmerId) || !mongoose.Types.ObjectId.isValid(ProductId)) {
        console.log('Invalid Farmer or Product ID');
        return resp.status(400).json({ message: 'Invalid Farmer or Product ID' });
    }

    try {
        if (!FarmerId || !ProductId) {
            return resp.status(400).json({ error: 'farmerId and productId are required' });
        }

        // Convert ProductId to ObjectId
        const productObjectId = new mongoose.Types.ObjectId(ProductId);

        // Find the farmer
        const Farm = await Farmer.findById(FarmerId);
        if (!Farm) {
            return resp.status(404).json({ message: 'Farmer not found' });
        }

        // Check if the product exists in the farmer's productSell array
        const productExists = Farm.productSell.some(product => product._id.toString() === productObjectId.toString());
        if (!productExists) {
            console.log('Product not found in farmer\'s productSell list');
            return resp.status(404).json({ message: 'Product not found in farmer\'s productSell list' });
        }

        // Pull the product from the productSell array
        const result = await Farmer.updateOne(
            { _id: FarmerId, 'productSell._id': productObjectId },
            { $pull: { productSell: { _id: productObjectId } } }
        );

        // console.log("RESULT", result);
        if (result.modifiedCount > 0) {
            console.log("Product ID from user deleted successfully");
            resp.status(200).json({ message: 'Product deleted successfully from user and collaborators' });
        } else {
            console.log("Not Deleted");
            resp.status(404).json({ message: 'Failed To Delete Product' });
        }
    } catch (err) {
        console.log("ErroR: ",err)
        resp.status(500).json({
            msg: "Error Message",
            error: err.message
        });
    }
});



// see my products added
app.get('/addProduct',async(req,resp)=>{
    try{
        const farmerID = req.query.farmerId
        // console.log(farmerID)
        const products = await Farmer.findOne(
            {_id: farmerID}
        )
        // console.log(products)
        resp.status(200).json({
            msg: "Fetched",
            farmerData: products
        })
    }catch(err){
        resp.status(500).json({
            msg: "Error in fetching product data",
            error: err.message
        })
    }
})
// BUY REQUEST----
app.post('/buyRequest', async(req,resp)=>{
    try{
        const sellerID = req.query.SellerId
        const buyerData = req.body
        
        // console.log("seller",sellerID)
        // console.log("DATA",buyerData)
        const buy = await Farmer.findByIdAndUpdate(
            sellerID,
            {$push: {order: buyerData}},
            {new: true}
        )
        // console.log("buy")
        // console.log("BUY",buy)
        if(!buy){
            return resp.status(404).send({
                msg: "Farmer Not Found"
            })
        }
        // console.log("!buy")
        resp.status(200).json({
            msg: "Successfully Ordered!"
        })
    }catch(err){
        console.log("R")
        resp.status(500).json({
            msg: "Not Ordered",
            error: err
        })
    }
})

app.post('/myOrderUpdateUser', async (req, resp) => {
    try {
        const buyerID = req.query.BuyerId;
        const buyerData = req.body;

        // console.log('Received buyerData:', buyerData);

        // Push the new order into the myOrder array in User schema
        const buy = await User.findByIdAndUpdate(
            buyerID,
            { $push: { myOrder: buyerData } },
            { new: true, runValidators: true }
        );

        if (!buy) {
            return resp.status(404).send({
                msg: "User Not Found"
            });
        }

        // Get the newly added order (assuming it's the last element in the array)
        const newOrder = buy.myOrder[buy.myOrder.length - 1]; // Last element in the array
        const newOrderId = newOrder._id.toString();
        // console.log("New Order ID: ", newOrderId);

        // Now, update the Farmer's order array with the new order ID
        const farmerUpdate = await Farmer.findByIdAndUpdate(
            buyerData.farmerId,
            {
                $push: {
                    order: {
                        ...buyerData,
                        userOrder: newOrderId // Add the order ID to the farmer's order array
                    }
                }
            },
            { new: true, runValidators: true }
        );

        if (!farmerUpdate) {
            return resp.status(404).send({
                msg: "Farmer Not Found"
            });
        }

        // Return the new order ID and confirmation of updates
        resp.status(200).json({
            msg: "Successfully Ordered!",
            newOrderID: newOrderId,
            newOrder: newOrder
        });

    } catch (err) {
        console.log("ERROR: ", err);
        resp.status(500).json({
            msg: "Not Ordered",
            error: err
        });
    }
});


//farmer-accept-request-post occurs in user from pending-to--accepted
app.post('/myOrderUpdateUserAccept', async(req,resp)=>{
    try{
        const buyerID = req.query.buyerId
        const buyerData = req.body
        
        // console.log("seller",sellerID)
        // console.log("DATA",buyerData)
        const buy = await User.findByIdAndUpdate(
            buyerID,
            {$push: {myOrder: {}}},
            {new: true}
        )
        // console.log("buy")
        // console.log("BUY",buy)
        if(!buy){
            return resp.status(404).send({
                msg: "Farmer Not Found"
            })
        }
        // console.log("!buy")
        resp.status(200).json({
            msg: "Successfully Ordered!"
        })
    }catch(err){
        console.log("R")
        resp.status(500).json({
            msg: "Not Ordered",
            error: err
        })
    }
})
// updating Acceptance in Farmer Orders----
app.post('/orderUpdateFarmerAccept', async (req, res) => {
    try {
        const userID = req.query.farmerId;
        const orderID = req.query.orderId;
        console.log("FarmerID",userID)
        console.log("FOrderID",orderID)


        if (!userID) {
            return res.status(400).json({ msg: "UserID not present" });
        }

        const user = await Farmer.findById(userID);
        if (!user) {
            return res.status(404).json({ msg: "No user found" });
        }
        // console.log("Farmer: ",user)

        // Convert orderID to an ObjectId to compare with user.myOrder._id
        const orderObjectId = new mongoose.Types.ObjectId(orderID);

        // Find the order within the user's myOrder array
        const order = await Farmer.updateOne(
            { _id: userID, "order._id": orderObjectId }, // Match the farmer and the specific order
            { $set: { "order.$.status": "Accepted!" } } // Update the status field
        );

        if (order.modifiedCount === 0) {
            console.log("Order not found or not updated");
            return res.status(404).json({ msg: "Order not found" });
        }

        // Return the found order as the response
        res.status(200).json({
            ProductData: order,
            msg: "Successfully Fetched"
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({ msg: err.message });
    }
});
// updating Acceptance in USER MYOrders----
app.post('/orderUpdateUserAccept', async (req, res) => {
    try {
        const userID = req.query.userId;
        const orderID = req.query.orderId;
        // console.log("UserID",userID)
        // console.log("UOrderID",orderID)

        if (!userID || !orderID) {
            return res.status(400).json({ msg: "UserID or OrderID not present" });
        }

        const user = await User.findById(userID);
        if (!user) {
            return res.status(404).json({ msg: "No user found" });
        }
        // console.log("User: ",user)

        // Convert orderID to an ObjectId to compare with user.myOrder._id
        const orderObjectId = new mongoose.Types.ObjectId(orderID);

        // Find the order within the user's myOrder array
        const order = await User.updateOne(
            { _id: userID, "myOrder._id": orderObjectId }, // Match the farmer and the specific order
            { $set: { "myOrder.$.status": "Accepted!" } } // Update the status field
        );

        if (order.modifiedCount === 0) {
            console.log("Order not found or not updated");
            return res.status(404).json({ msg: "Order not found" });
        }

        // Return the found order as the response
        res.status(200).json({
            ProductData: order,
            msg: "Successfully Fetched"
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({ msg: err.message });
    }
});

// =====================================================
// UPDATE ORDER STATUS — ecom pipeline (Order Placed → Processing → Shipped → Delivered)
// =====================================================
app.post('/updateOrderStatus', async (req, res) => {
    try {
        const { farmerId, orderId, userId, userOrderId, status } = req.query;
        const VALID = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];
        if (!VALID.includes(status)) {
            return res.status(400).json({ msg: 'Invalid status value' });
        }

        const farmerOrderId  = new mongoose.Types.ObjectId(orderId);
        const userOrderObjId = userOrderId ? new mongoose.Types.ObjectId(userOrderId) : null;

        // Update farmer's order array
        const farmerResult = await Farmer.updateOne(
            { _id: farmerId, 'order._id': farmerOrderId },
            { $set: { 'order.$.status': status } }
        );

        // Mirror to user's myOrder array
        if (userId && userOrderObjId) {
            await User.updateOne(
                { _id: userId, 'myOrder._id': userOrderObjId },
                { $set: { 'myOrder.$.status': status } }
            );
        }

        if (farmerResult.modifiedCount === 0) {
            return res.status(404).json({ msg: 'Order not found or already at this status' });
        }

        res.status(200).json({ msg: `Status updated to "${status}"` });
    } catch (err) {
        console.error('updateOrderStatus error:', err);
        res.status(500).json({ msg: err.message });
    }
});

// =====================================================
// RAZORPAY PAYMENT INTEGRATION ROUTES
// =====================================================

// Create Razorpay Order
app.post('/create-razorpay-order', createOrder);

// Verify Payment
app.post('/verify-payment', verifyPayment);

// Get Payment Status
app.get('/payment-status/:orderId/:userType/:userId', getPaymentStatus);

// =====================================================

app.listen(5000, ()=>{
    console.log("server is running on port 5000")
})