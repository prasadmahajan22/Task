require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cookiesParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');    
const { createTransporter } = require('./utils/sendEmail');
const path = require('path');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookiesParser());
app.use(express.static(path.join(__dirname, 'public')));

const limiter = rateLimit({
    windowMS: 60 * 1000,
    max: 20,
    message: 'Too many requests from this IP, please try again after a minute'
});
app.use('/api/auth', limiter);

connectDB(process.env.MONGO_URI || 'mongodb://localhost:27017/authdb');

const transporter = createTransporter(process.env);
app.set('transporter', transporter);
app.set('port', process.env.PORT || 5000);

app.use('/api/auth', authRoutes);

app.get('/health', (req, res) => 
    res.json({ok:true}));

const PORT = app.get('port');
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
    