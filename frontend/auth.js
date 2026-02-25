// Firebase config (same as yours)
const firebaseConfig = {
  apiKey: "AIzaSyDT5SuGE0VG3ONSSn60GxH7yFDq0Vo58hM",
  authDomain: "brandcraft-8b64b.firebaseapp.com",
  projectId: "brandcraft-8b64b",
  storageBucket: "brandcraft-8b64b.appspot.com",
  messagingSenderId: "111700933373",
  appId: "1:111700933373:web:08ec9e4057258817f0dc94"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

// SIGNUP
async function signup(email, password) {
  const userCredential = await auth.createUserWithEmailAndPassword(email, password);
  await userCredential.user.sendEmailVerification();
  alert("Verification email sent. Please check your inbox.");
}

// LOGIN
async function login(email, password) {
  const userCredential = await auth.signInWithEmailAndPassword(email, password);

  if (!userCredential.user.emailVerified) {
    alert("Please verify your email before logging in.");
    return;
  }

  localStorage.setItem("brandcraft_user", userCredential.user.email);

  // Save to backend SQLite
  await fetch("http://127.0.0.1:8000/api/save-user", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email: userCredential.user.email
    })
  });

  window.location.href = "index.html";
}

// LOGOUT
function logout() {
  auth.signOut();
  localStorage.removeItem("brandcraft_user");
  window.location.href = "login_new.html";
}
