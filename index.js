const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const ejs = require('ejs');
//const session = require('express-session');
const session = require("express-session");
const MongoStore = require("connect-mongo");
const User = require('./models/user');
const bcrypt = require('bcrypt');

const app = express();
dotenv.config();

const PORT = process.env.PORT || 8000;

app.set ('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true })); // for forms
app.use(express.json()); // for JSON


mongoose.connect(process.env.MONGO_URI)
.then(() => {console.log('Connected to MongoDB');
}) 
.catch((err) => {console.log(err); 
});

app.use(
  session({
    secret: "this is secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: "sessions",
    }),
    cookie: {
      httpOnly: true,
      secure: false,   // MUST be false on localhost
      sameSite: "lax", // IMPORTANT
      maxAge: 1000 * 60 * 60,
    },
  })
);



// const isAuthenticated = (req, res, next) => {
//     if (req.session.isAuthenticated) {
//         return next();
//     }
//     res.redirect('/login');
// };
const isAuthenticated = (req, res, next) => {
  console.log("AUTH CHECK:", req.session);

  if (req.session.isAuthenticated) {
    return next();
  }
  res.redirect('/login');
};

   
app.get('/signup', (req, res) => {
    res.render('register') 
});


app.get('/login', (req, res) => {
  if (req.session.isAuthenticated) {
    return res.redirect('/dashboard');
  }
  res.render('dashboard');
});


app.get('/dashboard', isAuthenticated, (req, res) => {
res.render('dashboard')});

app.post('/register', async (req, res) => {
try {
    const { username, email, password } = req.body;
 const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({ username, email, password: hashedPassword }); 
  await newUser.save(); 
  req.session.isAuthenticated = true;
req.session.userId = newUser._id.toString();
res.redirect('/dashboard');


} 
catch (err) {
    console.log(err);
    res.redirect('/signup'); 
}
});

 app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.redirect('/login');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.redirect('/login');

    req.session.isAuthenticated = true;
    req.session.userId = user._id.toString();

    // ✅ IMPORTANT
    req.session.save(err => {
      if (err) {
        console.error("Session save error:", err);
        return res.redirect('/login');
      }
      res.redirect('/dashboard');
    });

  } catch (err) {
    console.error(err);
    res.redirect('/login');
  }
});

app.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) throw err;
       // res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});


app.listen(PORT, () => {
console.log(`Server is running on port ${PORT}`);
}); 





