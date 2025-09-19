const nodemailer = require('nodemailer');
const createTransporter = (config) => {
    if (!config.EMAIL_HOST || !config.EMAIL_PORT || !config.EMAIL_USER) {
        return {
            sendMail: async (mailOptions) => {
                console.log('Email configuration is missing. Email not sent.');
                console.log('Mail Options:', mailOptions);
                console.log('END OF MESSAGE');
                return;
            }
        };
    }

    return nodemailer.createTransport({
        host: config.EMAIL_HOST,
        port: config.EMAIL_PORT || 587,
        secure: config.EMAIL_SECURE === 'true' || config.EMAIL_SECURE === true, 
        
        auth: {
            user: config.EMAIL_USER,
            pass: config.EMAIL_PASS
        }
    });
};

const sendResetEmail = async ({ to, resetUrl, transporter}) => {
    const mailOptions = {
        from: `"No Reply" <${process.env.EMAIL_USER || 'no-reply@example.com'}>`,
        to,
        subject: 'Password Reset Request',
        text: 'You requested a password reset. Click the link to reset (valid 5 minutes): ${resretUrl}',
        html: `<p>You requested a password reset. Click the link below to reset your password (valid for 5 minutes):</p>
              <p> <a href="${resetUrl}">${resetUrl}</a></p>`
    };
    return transporter.sendMail(mailOptions);
};

module.exports = { createTransporter, sendResetEmail };

