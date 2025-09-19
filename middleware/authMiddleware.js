const jwt = require('jsonwebtoken');
const { decode } = require('punycode');
const JWT_SECRET = process.env.JWT_SECRET;

module.exports = (req, res, next) => {
    const authHeader = req.headers.authorization|| req.cookies?.token;
    if (!authHeader) return res.status(401).json({ message: 'No token provided, authorization denied' });

    let token;
    if(authHeader.startsWith('Bearer')) token = authHeader.split(' ')[1];
    else token = authHeader;

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
       // req.userId =  payload.id;
       req.user = decoded;
        next();
    } catch(error) {
        return res.status(401).json({ message: 'Token is not valid' });
    }
};