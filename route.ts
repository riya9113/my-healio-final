import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import nodemailer from "nodemailer"; // 👈 Nodemailer use karke email automatic trigger hogi

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, phone, email, message } = body;

    // Contact Form Table (Existing lead-capture)
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS user_leads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        email VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const query = `
      INSERT INTO user_leads (name, phone, email, message)
      VALUES (?, ?, ?, ?);
    `;
    await dbPool.query(query, [name, phone, email, message]);
    console.log("➡️ Lead successfully saved to Cloud MySQL!");

    // =========================================================
    // 🎯 THE EMAIL LINK PIPELINE: Lead save hote hi direct email aayegi
    // =========================================================
    // =========================================================
    // 🎯 THE EMAIL LINK PIPELINE: CREDENTIALS FALLBACK MATRIX
    // =========================================================
    // .env se verify karenge, agar nahi mila toh direct constants use honge
    const activeEmailUser = process.env.EMAIL_USER || "myhealio299@gmail.com";
    const activeEmailPass = process.env.EMAIL_PASS || "qnlm sdoa txeo blf"; // 👈 Yahan apna 16-digit ka Gmail App Password string daal do bhai!

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: activeEmailUser,
        pass: activeEmailPass,
      },
      tls: {
        // Self-signed certificate check bypass active
        rejectUnauthorized: false
      }
    });

    // Email trigger mechanism
    await transporter.sendMail({
      from: `"Healio Contact Lead" <${email || "noreply@healio.com"}>`,
      to: "myhealio299@gmail.com", // 👈 Aapki real linked email ID jahan query receive karni hai
      subject: `❓ New Question Before Booking from ${name || "User"}`,
      html: `
        <h3>New Contact Form Entry Received</h3>
        <p><strong>Name:</strong> ${name || "N/A"}</p>
        <p><strong>Email Address:</strong> ${email || "N/A"}</p>
        <p><strong>Phone Number:</strong> ${phone || "N/A"}</p>
        <p><strong>Message / Question:</strong> ${message || "N/A"}</p>
        <br />
        <p>*This alert is securely routed via Aiven Cloud System pipeline*</p>
      `,
    });

    console.log("🚀 Notification email triggered to admin successfully!");

    return NextResponse.json({ success: true, message: "Lead saved and email query dispatched successfully!" });
  } catch (error: any) {
    console.error("Database & Email Pipeline Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// 🎯 Day 2: Relational Schema Design Auto-Initializer (Bina kisi chhedkhani ke as it is)
export async function GET() {
  try {
    // 1. users table ('GUEST' replaced with 'OTHER')
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('STUDENT', 'PARENT', 'OTHER', 'COUNSELOR', 'ADMIN') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. coaching_students (Whitelisted Data)
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS coaching_students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        roll_number VARCHAR(100) UNIQUE NOT NULL,
        coaching_name VARCHAR(100) NOT NULL,
        parent_phone VARCHAR(50) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE
      );
    `);

    // 3. student_profiles table (coaching_id and promo flags removed)
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS student_profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE,
        name VARCHAR(255) NOT NULL,
        age INT NOT NULL,
        email_id VARCHAR(255) UNIQUE NOT NULL,
        phone_no VARCHAR(50) NOT NULL,
        guardian_contact VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. parent_profiles table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS parent_profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE,
        parent_name VARCHAR(255) NOT NULL,
        parent_email VARCHAR(255) NOT NULL,
        parent_phone_no VARCHAR(50) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        student_age INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. other_profiles table (Added optional promo claimed flag here)
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS other_profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE,
        name VARCHAR(255) NOT NULL,
        age INT NOT NULL,
        phone_no VARCHAR(50) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        is_promo_claimed BOOLEAN DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. slots table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS slots (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slot_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        is_booked BOOLEAN DEFAULT FALSE,
        assigned_counsellor_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. bookings_and_payments table
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS bookings_and_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        slot_id INT NOT NULL,
        razorpay_order_id VARCHAR(255) UNIQUE NOT NULL,
        razorpay_payment_id VARCHAR(255) NULL,
        payment_status ENUM('PENDING', 'SUCCESS', 'FAILED') DEFAULT 'PENDING',
        gross_amount DECIMAL(10,2) NOT NULL,
        net_revenue DECIMAL(10,2) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    return NextResponse.json({
      success: true,
      message: "Day 2 Complete: All Core Relational Tables successfully constructed on Aiven with new updates!"
    });

  } catch (error: any) {
    console.error("Schema Construction Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}