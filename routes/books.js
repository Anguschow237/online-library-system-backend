var express = require('express');
var router = express.Router();

router.get('/', function (req, res, next) {
    // example data — replace with DB query later
    const books = [
        { id: 1, title: 'Book title 1', desc: 'This is a longer card with supporting text below as a natural lead-in to additional content. This content is a little bit longer.', image: '/images/book1.jpg' },
        { id: 2, title: 'Book title 2', desc: 'This card has supporting text below as a natural lead-in to additional content.', image: '/images/book2.jpg' },
        { id: 3, title: 'Book title 3', desc: 'This card has supporting text below as a natural lead-in to additional content.', image: '/images/book3.jpg' },
        { id: 4, title: 'Book title 4', desc: 'This is a longer card with supporting text below as a natural lead-in to additional content. This content is a little bit longer.', image: '/images/book4.jpg' },
        { id: 5, title: 'Book title 5', desc: 'This card has supporting text below as a natural lead-in to additional content.', image: '/images/book5.jpg' },
        { id: 6, title: 'Book title 6', desc: 'This card has supporting text below as a natural lead-in to additional content.', image: '/images/book6.jpg' }
    ];

    res.render('books', {
        title: 'Books',            // modified
        books: books,
        active: 'books'            // modified: mark Books active
    });
});



module.exports = router;