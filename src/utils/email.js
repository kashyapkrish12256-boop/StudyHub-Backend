import nodemailer from "nodemailer";
import Mailgen from "mailgen";
const sendEmail = async (options) => {
    if (!options) {
        throw new Error("Email options are required");
    }
    // Configure mailgen by setting a theme and your product info
    const mailGenerator = new Mailgen({
        theme: "default",
        product: {
            // Appears in header & footer of e-mails
            name: "StudyHub",
            link: "http://127.0.0.1:5500/index.html",
            // Optional product logo
            // logo: 'https://mailgen.js/img/logo.png'
        },
    });

    const email = options.emailContent;

    // Generate an HTML email with the provided contents
    const emailBody = mailGenerator.generate(email);

    // Generate the plaintext version of the e-mail (for clients that do not support HTML)
    const emailText = mailGenerator.generatePlaintext(email);

    if (!process.env.USER || !process.env.APP_PASSWORD) {
        throw new Error("Email credentials are missing");
    }
    const transporter = nodemailer.createTransport({
        service: "gmail",
        port : 2525,
        auth: {
            user: process.env.USER,
            pass: process.env.APP_PASSWORD,
        },
    });
    await transporter.sendMail({
        from: process.env.USER,
        to: options.email,
        subject: options.subject,
        text: emailText,
        html: emailBody,
    });
};

const emailVerificationMailGenContent = (username, verifyEmailLink) => {
    return {
        body: {
            name: username,
            intro: "Welcome to Mailgen! We're very excited to have you on board.",
            action: {
                instructions: "To verify your email, please click here:",
                button: {
                    color: "#22BC66", // Optional action button color
                    text: "Confirm your account",
                    link: verifyEmailLink,
                },
            },
            outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
        },
    };
};
const forgotPasswordMailGenContent = (username, resetPasswordLink) => {
    return {
        body: {
            name: username,
            intro: "We received a request to reset the password associated with your account.",
            action: {
                instructions:
                    "If you made this request, click the button below to reset your password:",
                button: {
                    color: "#E74C3C",
                    text: "Reset Password",
                    link: resetPasswordLink,
                },
            },
            outro: "If you didn't request a password reset, you can safely ignore this email. Your account will remain secure. This link will expire in 20 minutes.",
        },
    };
};
export {
    sendEmail,
    emailVerificationMailGenContent,
    forgotPasswordMailGenContent,
};
