const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendResetEmail } = require('../utils/sendEmail');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const REST_EXPIRE_MIN = parseInt(process.env.RESET_PASSWORD_TOKEN_EXPIRE_MIN || '5', 10);

exports.signup = async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;
        if(!firstName || !lastName || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        const existing = await User.findOne({ email: email.toLowerCase() });
        if (existing)
            return res.status(400).json({ message: 'Email already in use' });
            
        const user = new User({ firstName, lastName, email, password});
        await user.save();
        const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        
        res.status(201).json({
            message: 'User Created Successfully',
            token,
            user: { id: user.id, firstName:user.firstName, lastName:user.lastName, email:user.email}
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

       exports.login = async (req, res) => {
        try {
            const { email, password } = req.body;
            if(!email || !password) return res.status(400).json({ message: 'Email and password are required' });

            const user = await User.findOne({ email: email.toLowerCase() });
            if (!user) return res.status(400).json({ message: 'Invalid email or password' });   
            const isMatch = await user.comparePassword(password);
            if (!isMatch) return res.status(400).json({ message: 'Invalid email or password' });
            const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
            res.status(200).json({
                message: 'Login successful',
                token,
                user: { id: user.id, firstName:user.firstName, lastName:user.lastName, email:user.email}
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    };
          exports.getMe = async (req, res) => {
        try {
            const user = await User.findById(req.user.id).select('-password');
            if (!user) return res.status(404).json({ message: 'User not found' });
            res.status(200).json({ user });
        } catch (error) {
            console.error('Get Me error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    };

    exports.forgotPassword = async (req, res) => {
        try {
            const { email } = req.body;
            if(!email) return res.status(400).json({ message: 'Email is required' });
            const user = await User.findOne({ email: email.toLowerCase() });
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
        }
    
    
        const rawToken = crypto.randomBytes(32).toString('hex');
        const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordToken = hashed;
        user.resetPasswordExpires = Date.now() + REST_EXPIRE_MIN * 60 * 1000; // 5 minutes
        await user.save({ validateBeforeSave: false });

        const base = process.env.CLIENT_BASE_URL || `${req.protocol}://${req.get('host')}`;
        const resetUrl = `${base}/reset-password?token=${rawToken}&id=${user._id}`;

        const transporter = req.app.get('transporter');
        await sendResetEmail({ to: user.email, resetUrl, transporter });

        res.json({ message: 'If that email is registered, you will receive a password reset link' });
    } catch (error) {
        console.error('Forgot Password error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
 exports.renderResetPage = async (req, res) => {

    res.sendFile(require('path').join(__dirname, '..','public','reset.html'));
 };
    exports.resetPassword = async (req, res) => {
        try {
            const { token, id } = req.query;
            const { password, confirmPassword } = req.body;
            if (!token || !id) return res.status(400).json({ message: 'Invalid or missing token/id' });
            if (!password || !confirmPassword) return res.status(400).json({ message: 'Password and confirm password are required' });
            if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });

            const hashed = require('crypto').createHash('sha256').update(token).digest('hex');
            const user = await User.findOne({ _id: id, resetPasswordToken: hashed, resetPasswordExpires: { $gt: Date.now() } });
            if (!user) return res.status(400).json({ message: 'Invalid or expired token' });
            user.password = password;
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();
            res.json({ message: 'Password has been reset successfully' });
        } catch (error) {
            console.error('Reset Password error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    };

