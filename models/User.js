const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({ 
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        maxlength: 100},
    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim:true,
        maxlength: 100},
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase:true,
        validate: [validator.isEmail, 'Please provide a valid email address']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
    },
        resetPasswordToken: { type: String },
        resetPasswordExpires: { type: Date }
    },

    {

        timestamps: true
    }
);

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
module.exports = User;