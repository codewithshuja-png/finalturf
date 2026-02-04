// FIREBASE CONFIG 
var firebaseConfig = {
  apiKey: "AIzaSyCLhd-t8akP6u1xhguCj7K6RmS3dMf_5Gs",
  authDomain: "sameer-dange-sports-turf.firebaseapp.com",
  projectId: "sameer-dange-sports-turf",
};
firebase.initializeApp(firebaseConfig);
var db = firebase.firestore();

firebase.firestore().settings({ ignoreUndefinedProperties: true });

// =========================
// BOOK TURF + PAYMENT FLOW
// =========================

function addBooking() {
  const name = document.getElementById("playerName").value.trim();
  const mobile = document.getElementById("playerMobile").value.trim();
  const date = document.getElementById("bookingDate").value;
  const slot = document.getElementById("timeSlot").value;
  const amount = document.getElementById("advanceAmount").value;

  if (!name || !mobile || mobile.length !== 10 || !date || !slot || !amount) {
  alert("Please fill all details with valid mobile number");
  return;
}

  // Ask backend to create Razorpay order
  fetch("https://backend-wa2n.onrender.com", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount })
  })
  .then(res => res.json())
  .then(order => {

    // Razorpay Checkout options
    const options = {
      key: "rzp_test_SC59JYI16EEzBd",   // <-- replace with real key
      amount: order.amount,
      currency: "INR",
      name: "Dange Sports Turf",
      description: "Advance Payment",
      order_id: order.id,

      // THIS IS THE RAZORPAY HANDLER
      handler: function (response) {
        verifyAndBook(response, {
          name,
          date,
          slot,
          amount
        });
      },

      modal: {
        ondismiss: function () {
          alert("Payment cancelled");
        }
      }
    };

    // Open Razorpay popup
    const rzp = new Razorpay(options);
    rzp.open();
  });
}

function verifyAndBook(payment, booking) {
  fetch("http://localhost:5000/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: payment.razorpay_order_id,
      razorpay_payment_id: payment.razorpay_payment_id,
      razorpay_signature: payment.razorpay_signature,
      booking
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert("✅ Booking Successful!");
      loadBookings();
    } else {
      alert("❌ Payment verification failed");
    }
  });
}

// =================
// LOAD BOOKINGS
// =================
function loadBookings() {
  const list = document.getElementById("list");
  const todayList = document.getElementById("todayList");
  const filterDate = document.getElementById("filterDate").value;

  list.innerHTML = "";
  todayList.innerHTML = "";

  const today = new Date().toISOString().split("T")[0];

  let query = db.collection("bookings").orderBy("createdAt", "desc");

  if (filterDate) {
    query = query.where("date", "==", filterDate);
  }

  query.onSnapshot(snapshot => {
    list.innerHTML = "";
    todayList.innerHTML = "";

    snapshot.forEach(doc => {
      const b = doc.data();

      const item = `
        <div class="booking">
          <b>${b.name}</b> (${b.mobile})<br>
          ${b.date} | ${b.slot}<br>
          ₹${b.amount} - ${b.Status}
        </div>
      `;

      list.innerHTML += item;

      if (b.date === today) {
        todayList.innerHTML += item;
      }
    });
  });
}

function openAdmin() {
  document.getElementById("adminModal").style.display = "block";
}

function closeAdmin() {
  document.getElementById("adminModal").style.display = "none";
}

let isAdmin = false;

function adminLogin() {
  const u = document.getElementById("adminUser").value;
  const p = document.getElementById("adminPass").value;

  if (u === "dangesportsturf" && p === "9914") {
    isAdmin = true;
    document.getElementById("adminStatus").innerText = "Admin Logged In";
    closeAdmin();
    loadBookings();
  } else {
    document.getElementById("adminStatus").innerText = "Wrong Credentials";
  }
}

// Auto load bookings on page load
window.onload = function () {
  loadBookings();
};

// =========================
// SECRET ADMIN ACCESS
// =========================

let pressTimer;

const secret = document.getElementById("secretAdmin");

if (secret) {

  secret.addEventListener("touchstart", () => {
    pressTimer = setTimeout(openAdmin, 2000); // 2 sec long press
  });

  secret.addEventListener("touchend", () => {
    clearTimeout(pressTimer);
  });

  secret.addEventListener("mousedown", () => {
    pressTimer = setTimeout(openAdmin, 2000);
  });

  secret.addEventListener("mouseup", () => {
    clearTimeout(pressTimer);
  });

}

function payNow() {

  var options = {
    key: "rzp_test_SC59JYI16EEzBd",  

    amount: 50000, // ₹500 = 50000 paise

    currency: "INR",

    name: "Sameer Dange Sports Turf",

    description: "Turf Booking",

    handler: function (response) {

      alert("Payment Successful");

      console.log(response.razorpay_payment_id);

      saveBooking(response.razorpay_payment_id);
    }
  };

  var rzp = new Razorpay(options);
  rzp.open();
}

function saveBooking(paymentId){

db.collection("bookings").add({

  paymentId: paymentId,

  status: "PAID",

  createdAt: firebase.firestore.FieldValue.serverTimestamp()

})

.then(()=>{

 alert("Booking Confirmed!");

})

.catch(e=>alert(e.message));

}

