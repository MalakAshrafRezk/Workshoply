# Workshoply

**Workshoply** is a web-based workshop discovery and booking platform
that helps users explore workshops, view detailed information, and
reserve seats online. Workshops are organized into categories, and users
can create accounts to manage their bookings. The platform also provides
an admin management interface for creating, updating, and deleting
workshops.

The application uses a MongoDB database to store users, workshops, and
registrations. It includes authentication, role-based access control,
and booking logic that keeps workshop availability and registration
information synchronized.

**Course:** Web Programming --- Fall 2026\
**Faculty:** Faculty of Computers and Data Science\
**University:** Alexandria University

------------------------------------------------------------------------

## Team Members

  ------------------------------------------------------------------------
  No.               Full Name         Student ID        Main Contribution
  ----------------- ----------------- ----------------- ------------------
  1                 Maii Walid        2406247754        Database and
                    Mohamed Abdelgwad                   Workshop Data:
                    ElAhmer                             MongoDB models,
                                                        schemas,
                                                        validation, sample
                                                        workshop data, and
                                                        database seeding.

  2                 Hamsa Ihab        2406244140        Workshops Listing
                    Mohamed Khairy                      and Workshops API:
                    Abd El Aziz                         workshop browsing,
                                                        search, category
                                                        filtering,
                                                        sorting, and
                                                        workshop-related
                                                        API integration.

  3                 Malak Ashraf Rezk 2406244711        Registration
                    Adam Ahmed                          System and Booking
                                                        API: booking
                                                        forms,
                                                        registration
                                                        validation, seat
                                                        reservation, and
                                                        booking-related
                                                        backend logic.

  4                 Farah Ibrahim     2406247746        Landing Page and
                    Ahmed Ibrahim                       API Integration:
                                                        homepage
                                                        implementation,
                                                        theme switching,
                                                        featured
                                                        workshops, and
                                                        dynamic API
                                                        integration.

  5                 Nourhan Essam     2406249584        Workshop Details
                    Abdelrazek Ali                      and Booking
                    Morsy                               Integration:
                                                        workshop details
                                                        display and
                                                        connecting the
                                                        booking form to
                                                        the backend API.

  6                 Hla Essam Abo     2406242151        Workshop
                    Elwafa Aly                          Management: admin
                                                        management page,
                                                        workshop creation,
                                                        editing, deletion,
                                                        and management
                                                        interface
                                                        integration.

  7                 Menna Emad Eldin  2406248838        My Bookings and
                    Anwar Abdo                          Integration &
                                                        Testing:
                                                        displaying user
                                                        bookings, booking
                                                        cancellation, API
                                                        tests, and project
                                                        documentation.
  ------------------------------------------------------------------------

------------------------------------------------------------------------

## Tech Stack

### Front-end

-   **HTML5** --- Page structure and content.
-   **CSS3** --- Styling, responsive layouts, and light/dark themes
    using CSS variables.
-   **JavaScript (Vanilla JS)** --- Dynamic page behavior, DOM
    manipulation, form handling, and API communication.
-   **Fetch API** --- Sending HTTP requests to the backend.
-   **Google Fonts** --- Typography.
-   **Font Awesome** --- Icons.

### Back-end

-   **Node.js** --- JavaScript runtime environment.
-   **Express.js** --- REST API and server-side application framework.
-   **MongoDB** --- NoSQL database for storing application data.
-   **Mongoose** --- MongoDB object modeling, schemas, validation, and
    relationships.
-   **bcryptjs** --- Password hashing and verification.
-   **JSON Web Token (JWT)** --- User authentication.
-   **CORS** --- Cross-origin resource sharing.
-   **dotenv** --- Environment variable configuration.
-   **Nodemon** --- Automatically restarts the server during
    development.

------------------------------------------------------------------------

## Project Structure

``` text
workshoply/
├── backend/
│   ├── middleware/auth.js
│   ├── models/        (User.js, Workshop.js, Registration.js)
│   ├── routes/        (auth.js, workshops.js, registrations.js)
│   ├── utils/         (helpers.js, bookings.js)
│   ├── tests/api.test.js
│   ├── server.js
│   ├── data.js
│   ├── seed.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── assets/gallery/
│   ├── css/pages.css
│   ├── js/            (api.js, common.js)
│   ├── main.html, workshops.html, workshop-details.html
│   ├── manage.html, my-bookings.html, login.html, register.html
│   ├── style.css
│   └── script.js
├── README.md
└── .gitignore
```

------------------------------------------------------------------------

## Getting Started --- How to Run

Follow these steps to install and run Workshoply locally.

### 1. Prerequisites

Install the following before running the project:

-   **Node.js and npm** --- Install Node.js (version 18 or newer is
    recommended). npm is included with Node.js.
-   **MongoDB** --- Install MongoDB Community Server and make sure the
    MongoDB service is running, or prepare a MongoDB Atlas connection
    string.
    -   The local MongoDB server must run as a single-node replica set
        named `rs0`, because the application uses MongoDB Change
        Streams.
-   **Git** --- Optional, if you are cloning the repository.

### 2. Clone the Repository

``` bash
git clone <repository-url>
cd workshoply
```

### 3. Configure Environment Variables

Navigate to the `backend` directory:

``` bash
cd backend
```

Create a `.env` file inside the `backend` folder by copying the provided
`.env.example` file.

The environment file should contain:

``` env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/workshoply?replicaSet=rs0
JWT_SECRET=change-this-to-a-long-random-text
ADMIN_EMAIL=admin@workshoply.com
ADMIN_PASSWORD=Admin12345
```

**Environment Variables:**

  -------------------------------------------------------------------------------------------------------
  Variable                Description             Default Value
  ----------------------- ----------------------- -------------------------------------------------------
  `PORT`                  Port used by the        `3000`
                          Express server.         

  `MONGODB_URI`           MongoDB connection      `mongodb://127.0.0.1:27017/workshoply?replicaSet=rs0`
                          string.                 

  `JWT_SECRET`            Secret used to sign and No `.env` value is required for the development
                          verify authentication   fallback, but it should be configured.
                          tokens.                 

  `ADMIN_EMAIL`           Email of the admin      `admin@workshoply.com`
                          account created by the  
                          seed script.            

  `ADMIN_PASSWORD`        Password of that admin  `Admin12345`
                          account.                
  -------------------------------------------------------------------------------------------------------

> **Important:** Replace the development JWT secret with a strong,
> private random value. Do not commit your `.env` file or share its
> contents.

### 4. Install Dependencies

From inside the `backend` directory, run:

``` bash
npm install
```

This installs the dependencies listed in `package.json`.

### 5. Seed the Database

Run:

``` bash
npm run seed
```

The seed script initializes the database with:

-   The sample workshops from `backend/data.js`.
-   One admin account.

**Important:** Running the seed script again clears the existing
registrations, workshops, and users before inserting the sample data. Do
not run it on a database containing data you want to keep.

### 6. Enable Registration Pre-Images

The application uses a Change Stream to synchronize workshop booking
counts when a registration is deleted directly from MongoDB. After the
first seed run, connect to the `workshoply` database with `mongosh` and
run:

``` javascript
db.runCommand({
  collMod: "registrations",
  changeStreamPreAndPostImages: { enabled: true }
})
```

The command should return `ok: 1`. The MongoDB replica set must already
be initialized as `rs0`.

### 7. Start the Development Server

Run:

``` bash
npm run dev
```

The application will connect to MongoDB and start the Express server.

Open the following URL in your browser:

**http://localhost:3000**

Express serves the front-end pages directly, so a separate front-end
server is not required.

------------------------------------------------------------------------

## Admin Account

Created by `npm run seed` (values can be changed in `.env`):

  Role    Email                    Password
  ------- ------------------------ --------------
  Admin   `admin@workshoply.com`   `Admin12345`

To try the site as a regular user, create an account from the Register
page.

To run the API tests (MongoDB must be running): `npm test`.

------------------------------------------------------------------------

## Main Features

### 1. Landing Page

-   Introduces the Workshoply platform.
-   Displays featured workshops loaded dynamically from the backend.
-   Provides navigation to the main application pages.
-   Supports light and dark themes.
-   Includes responsive page layouts.

### 2. Workshops Listing

-   Displays available workshops.
-   Organizes workshops into categories:
    -   Technology
    -   Design
    -   Business
    -   Creative
-   Supports searching by workshop title or instructor.
-   Supports category filtering and sorting.
-   Displays workshop information and availability.

### 3. Workshop Details and Booking

-   Displays detailed information about a selected workshop.
-   Retrieves workshop information using its ID.
-   Allows authenticated users to reserve seats.
-   Validates the requested number of seats.
-   Displays success or error messages after booking.

### 4. Authentication

-   User registration and login.
-   Password hashing using bcryptjs.
-   JWT-based authentication.
-   Role-based authorization for protected operations.
-   Authentication tokens are stored in browser local storage and sent
    with protected API requests.

### 5. My Bookings

-   Displays the logged-in user's bookings.
-   Shows related workshop information.
-   Allows users to cancel their own bookings.

### 6. Admin Workshop Management

-   Admin-only management page.
-   Displays workshops in a management table.
-   Allows admins to add new workshops.
-   Allows admins to edit existing workshops.
-   Allows admins to delete workshops.
-   Provides access to registration management through the backend.

------------------------------------------------------------------------

## Database Design

Workshoply uses three main MongoDB collections represented by Mongoose
models.

### User Model

Stores registered user information.

  Field            Description
  ---------------- -------------------------------
  `name`           User's full name.
  `email`          User's email address; unique.
  `passwordHash`   Hashed password.
  `role`           User role: `user` or `admin`.

### Workshop Model

Stores workshop information.

  Field           Description
  --------------- -----------------------------
  `title`         Workshop title.
  `category`      Workshop category.
  `instructor`    Instructor's name.
  `date`          Workshop date.
  `time`          Workshop time.
  `price`         Price per seat.
  `seats`         Total workshop capacity.
  `booked`        Number of reserved seats.
  `level`         Workshop difficulty level.
  `image`         Workshop image path or URL.
  `description`   Workshop description.
  `learn`         List of learning outcomes.

### Registration Model

Stores booking information and references the related user and workshop.

  Field                       Description
  --------------------------- -------------------------------------
  `user`                      Reference to the User document.
  `workshop`                  Reference to the Workshop document.
  `name`                      Name associated with the booking.
  `email`                     Email associated with the booking.
  `phone`                     Optional contact number.
  `seats`                     Number of reserved seats.
  `totalPrice`                Total booking price.
  `createdAt` / `updatedAt`   Registration timestamps.

### Booking and Data Consistency

The backend maintains consistency between registrations and workshop
availability:

-   Creating a booking reserves the requested seats.
-   The backend checks availability before confirming a reservation.
-   Seat reservation uses an atomic database update to prevent
    overbooking.
-   Cancelling a booking releases the reserved seats.
-   A workshop cannot be reduced to a capacity lower than the number of
    seats already booked.
-   Deleting a workshop also deletes its associated registrations.

------------------------------------------------------------------------

## Authentication and Authorization

Workshoply uses JSON Web Tokens (JWT) to authenticate users.

After a successful login or registration:

1.  The backend generates a JWT.
2.  The front-end stores the token in `localStorage`.
3.  The shared API helper sends the token with protected requests using
    the following header:

``` http
Authorization: Bearer <token>
```

### Access Levels

  -----------------------------------------------------------------------
  User Type                           Permissions
  ----------------------------------- -----------------------------------
  Public Visitor                      Browse workshops, view workshop
                                      details, register, and log in.

  Authenticated User                  All public features, create
                                      bookings, view their own bookings,
                                      and cancel their bookings.

  Admin                               Manage workshops and access all
                                      registrations, in addition to
                                      regular user capabilities.
  -----------------------------------------------------------------------

The backend enforces authorization. Hiding a page or button in the
front-end is not considered a security control.

------------------------------------------------------------------------

## API Documentation

All API endpoints use the following base URL when running locally:

``` text
http://localhost:3000/api
```

Requests that send data should use JSON:

``` http
Content-Type: application/json
```

Protected endpoints require a valid JWT in the `Authorization` header.

### 1. Authentication Routes

  ----------------------------------------------------------------------------
  Method            Endpoint               Access            Description
  ----------------- ---------------------- ----------------- -----------------
  POST              `/api/auth/register`   Public            Creates a new
                                                             user account and
                                                             returns a JWT and
                                                             public user
                                                             information.

  POST              `/api/auth/login`      Public            Authenticates an
                                                             existing user and
                                                             returns a JWT and
                                                             public user
                                                             information.

  GET               `/api/auth/me`         Authenticated     Returns
                                                             information about
                                                             the currently
                                                             authenticated
                                                             user.
  ----------------------------------------------------------------------------

**Registration request example:**

``` json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "Example123"
}
```

**Login request example:**

``` json
{
  "email": "user@example.com",
  "password": "Example123"
}
```

### 2. Workshop Routes

  -----------------------------------------------------------------------------------
  Method            Endpoint                      Access            Description
  ----------------- ----------------------------- ----------------- -----------------
  GET               `/api/workshops`              Public            Retrieves
                                                                    workshops, with
                                                                    optional
                                                                    filtering,
                                                                    searching,
                                                                    sorting, and
                                                                    limiting.

  GET               `/api/workshops/categories`   Public            Returns the
                                                                    distinct workshop
                                                                    categories
                                                                    available in the
                                                                    database.

  GET               `/api/workshops/:id`          Public            Retrieves a
                                                                    specific workshop
                                                                    by its ID.

  POST              `/api/workshops`              Admin             Creates a new
                                                                    workshop.

  PUT               `/api/workshops/:id`          Admin             Updates an
                                                                    existing
                                                                    workshop.

  DELETE            `/api/workshops/:id`          Admin             Deletes a
                                                                    workshop and its
                                                                    associated
                                                                    registrations.
  -----------------------------------------------------------------------------------

**Available query parameters for `GET /api/workshops`:**

  -----------------------------------------------------------------------
  Parameter               Example                 Description
  ----------------------- ----------------------- -----------------------
  `category`              `?category=Design`      Filters workshops by
                                                  category.

  `search`                `?search=JavaScript`    Searches workshop
                                                  titles and instructor
                                                  names.

  `sort`                  `?sort=price`           Sorts by price.
                                                  Supported values:
                                                  `price` and `seats`.
                                                  Results are sorted by
                                                  date by default.

  `limit`                 `?limit=6`              Limits the number of
                                                  returned workshops.
  -----------------------------------------------------------------------

### 3. Registration Routes

  --------------------------------------------------------------------------------
  Method            Endpoint                   Access            Description
  ----------------- -------------------------- ----------------- -----------------
  GET               `/api/registrations`       Authenticated     Retrieves
                                                                 registrations.
                                                                 Regular users see
                                                                 only their own;
                                                                 admins can view
                                                                 all
                                                                 registrations.

  POST              `/api/registrations`       Authenticated     Creates a booking
                                                                 and reserves
                                                                 seats in the
                                                                 selected
                                                                 workshop.

  DELETE            `/api/registrations/:id`   Owner / Admin     Cancels a booking
                                                                 and releases its
                                                                 reserved seats.
  --------------------------------------------------------------------------------

**Available query parameters for `GET /api/registrations`:**

  ---------------------------------------------------------------------------
  Parameter               Example                     Description
  ----------------------- --------------------------- -----------------------
  `email`                 `?email=user@example.com`   Allows an admin to
                                                      filter registrations by
                                                      email.

  `workshop`              `?workshop=<workshopId>`    Filters registrations
                                                      by workshop ID.
  ---------------------------------------------------------------------------

**Booking request example:**

``` json
{
  "workshop": "WORKSHOP_ID",
  "name": "Example User",
  "phone": "01000000000",
  "seats": 2
}
```

The booking email is taken from the authenticated account, and the total
price is calculated by the backend.

### 4. HTTP Status Codes and Error Handling

The API returns JSON error responses when a request cannot be completed.

  -----------------------------------------------------------------------
  Status Code                         Meaning
  ----------------------------------- -----------------------------------
  `400`                               Invalid or missing input, invalid
                                      ID, or validation error.

  `401`                               Authentication is required, or the
                                      token is invalid or expired.

  `403`                               The authenticated user does not
                                      have permission to perform the
                                      operation.

  `404`                               The requested resource or API route
                                      was not found.

  `409`                               Conflict, such as an already
                                      registered email or insufficient
                                      available seats.

  `429`                               Too many login or register
                                      attempts.

  `500`                               Unexpected server-side error.
  -----------------------------------------------------------------------

Example error response:

``` json
{
  "error": "Workshop not found"
}
```

------------------------------------------------------------------------

## Screenshots

### Landing Page --- Light Mode

![Workshoply Landing Page - Light Mode](screenshots/landing-light.png)

### Landing Page --- Dark Mode

![Workshoply Landing Page - Dark Mode](screenshots/landing-dark.png)

### Workshops Listing

  ---------------------------------------------------------------------------------
  Light Mode                                Dark Mode
  ----------------------------------------- ---------------------------------------
  ![Workshops -                             ![Workshops -
  Light](screenshots/workshops-light.png)   Dark](screenshots/workshops-dark.png)

  ---------------------------------------------------------------------------------

### Workshop Details

  -----------------------------------------------------------------------------
  Light Mode                              Dark Mode
  --------------------------------------- -------------------------------------
  ![Details -                             ![Details -
  Light](screenshots/details-light.png)   Dark](screenshots/details-dark.png)

  -----------------------------------------------------------------------------

### Login and Register

  -------------------------------------------------------------------------
  Light Mode                            Dark Mode
  ------------------------------------- -----------------------------------
  ![Login -                             ![Login -
  Light](screenshots/login-light.png)   Dark](screenshots/login-dark.png)

  -------------------------------------------------------------------------

  -------------------------------------------------------------------------------
  Light Mode                               Dark Mode
  ---------------------------------------- --------------------------------------
  ![Register -                             ![Register -
  Light](screenshots/register-light.png)   Dark](screenshots/register-dark.png)

  -------------------------------------------------------------------------------

### My Bookings

  -------------------------------------------------------------------------------------
  Light Mode                                  Dark Mode
  ------------------------------------------- -----------------------------------------
  ![My Bookings -                             ![My Bookings -
  Light](screenshots/my-bookings-light.png)   Dark](screenshots/my-bookings-dark.png)

  -------------------------------------------------------------------------------------

### Manage Workshops

  ---------------------------------------------------------------------------
  Light Mode                             Dark Mode
  -------------------------------------- ------------------------------------
  ![Manage -                             ![Manage -
  Light](screenshots/manage-light.png)   Dark](screenshots/manage-dark.png)

  ---------------------------------------------------------------------------

------------------------------------------------------------------------

**Workshoply --- Discover. Learn. Connect.**
