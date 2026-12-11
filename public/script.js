
// Vibely - Main JavaScript

const defaultPeople = ["Keerthi", "Dinesh", "Priya", "Arun", "Divya", "Rahul"];

let users = JSON.parse(localStorage.getItem("vibelyUsers") || "[]");
let posts = JSON.parse(localStorage.getItem("vibelyPosts") || "[]");
let reels = JSON.parse(localStorage.getItem("vibelyReels") || "[]");
let messages = JSON.parse(localStorage.getItem("vibelyMessages") || "{}");
let following = JSON.parse(localStorage.getItem("vibelyFollowing") || "{}");

let currentUser = localStorage.getItem("vibelyCurrentUser") || "";
let selectedFriend = "";

function saveData() {
  localStorage.setItem("vibelyUsers", JSON.stringify(users));
  localStorage.setItem("vibelyPosts", JSON.stringify(posts));
  localStorage.setItem("vibelyReels", JSON.stringify(reels));
  localStorage.setItem("vibelyMessages", JSON.stringify(messages));
  localStorage.setItem("vibelyFollowing", JSON.stringify(following));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// AUTHENTICATION

function showRegister() {
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("registerForm").classList.remove("hidden");
}

function showLogin() {
  document.getElementById("registerForm").classList.add("hidden");
  document.getElementById("loginForm").classList.remove("hidden");
}

function register() {
  const name = document.getElementById("registerName").value.trim();
  const password = document.getElementById("registerPassword").value;

  if (!name || !password) return alert("Enter all details");

  if (users.some(u => u.name.toLowerCase() === name.toLowerCase())) {
    return alert("Username already exists");
  }

  users.push({ name, password });
  saveData();

  alert("Registration successful! Please login.");
  showLogin();
}

function login() {
  const name = document.getElementById("loginName").value.trim();
  const password = document.getElementById("loginPassword").value;

  const user = users.find(u =>
    u.name.toLowerCase() === name.toLowerCase() &&
    u.password === password
  );

  if (!user) return alert("Invalid username or password");

  currentUser = user.name;
  localStorage.setItem("vibelyCurrentUser", currentUser);
  startApp();
}

function logout() {
  localStorage.removeItem("vibelyCurrentUser");
  location.reload();
}

function startApp() {
  document.getElementById("authPage").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");

  document.getElementById("sideUsername").textContent = currentUser;
  document.getElementById("profileUsername").textContent = currentUser;

  showPage("homePage");
  renderAll();
}

function renderAll() {
  renderPeople();
  renderPosts();
  renderProfile();
  renderChatUsers();
  renderReels();
}

// PAGE NAVIGATION

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  document.getElementById(pageId).classList.remove("hidden");

  if (pageId === "messagesPage") renderChatUsers();
  if (pageId === "reelsPage") renderReels();
  if (pageId === "friendsPage") renderPeople();
  if (pageId === "profilePage") renderProfile();
}

// FRIENDS AND FOLLOWERS

function getFollowing() {
  return following[currentUser] || [];
}

function getFollowers(name) {
  return Object.keys(following).filter(user =>
    following[user].includes(name)
  );
}

function renderPeople() {
  const people = users.filter(u => u.name !== currentUser);
  const followed = getFollowing();

  const makePerson = name => `
    <div class="person">
      <div class="person-avatar">👤</div>
      <b>${escapeHTML(name)}</b>
      <br>
      <button onclick="toggleFollow('${escapeHTML(name)}')">
        ${followed.includes(name) ? "Following" : "Follow"}
      </button>
    </div>
  `;

  document.getElementById("homePeople").innerHTML =
    people.map(u => makePerson(u.name)).join("") ||
    "<p>No other users registered yet.</p>";

  document.getElementById("peopleList").innerHTML =
    people.map(u => `
      <div class="person-row">
        <span>👤 ${escapeHTML(u.name)}</span>
        <button onclick="toggleFollow('${escapeHTML(u.name)}')">
          ${followed.includes(u.name) ? "Following" : "Follow"}
        </button>
      </div>
    `).join("") || "<p>No users found.</p>";

  document.getElementById("followingList").innerHTML =
    followed.map(name => `
      <div class="person-row">
        <span>👤 ${escapeHTML(name)}</span>
        <button onclick="openChat('${escapeHTML(name)}');showPage('messagesPage')">Message</button>
      </div>
    `).join("") || "<p>Not following anyone yet.</p>";

  document.getElementById("followersList").innerHTML =
    getFollowers(currentUser).map(name => `
      <div class="person-row">👤 ${escapeHTML(name)}</div>
    `).join("") || "<p>No followers yet.</p>";

  renderProfile();
}

function toggleFollow(name) {
  following[currentUser] = following[currentUser] || [];

  if (following[currentUser].includes(name)) {
    following[currentUser] = following[currentUser].filter(n => n !== name);
  } else {
    following[currentUser].push(name);
  }

  saveData();
  renderPeople();
}

// POSTS

function createPost() {
  const text = document.getElementById("postText").value.trim();
  const file = document.getElementById("postImage").files[0];

  if (!text && !file) return alert("Write something or select an image");

  const savePost = image => {
    posts.unshift({
      id: Date.now(),
      user: currentUser,
      text,
      image,
      likes: [],
      comments: [],
      date: new Date().toLocaleString()
    });

    saveData();
    document.getElementById("postText").value = "";
    document.getElementById("postImage").value = "";
    renderPosts();
    renderProfile();
  };

  if (file) {
    if (!file.type.startsWith("image/")) return alert("Choose an image");
    if (file.size > 2 * 1024 * 1024) return alert("Choose an image under 2 MB");

    const reader = new FileReader();
    reader.onload = e => savePost(e.target.result);
    reader.readAsDataURL(file);
  } else {
    savePost("");
  }
}

function renderPosts() {
  const feed = document.getElementById("postFeed");

  feed.innerHTML = posts.map(post => `
    <div class="card post-card">
      <div class="post-header">
        <div class="person-avatar">👤</div>
        <div>
          <b>${escapeHTML(post.user)}</b><br>
          <small>${escapeHTML(post.date)}</small>
        </div>
      </div>

      <p>${escapeHTML(post.text)}</p>

      ${post.image ? `<img class="post-image" src="${post.image}" alt="Post image">` : ""}

      <div class="post-actions">
        <button onclick="likePost(${post.id})">
          ❤️ ${post.likes.length} Likes
        </button>
        <button onclick="commentPost(${post.id})">
          💬 ${post.comments.length} Comments
        </button>
      </div>

      <div>
        ${post.comments.map(c => `
          <div class="comment">
            <b>${escapeHTML(c.user)}:</b> ${escapeHTML(c.text)}
          </div>
        `).join("")}
      </div>
    </div>
  `).join("") || "<div class='card empty-text'>No posts yet. Create your first post!</div>";

  renderProfile();
}

function likePost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  if (post.likes.includes(currentUser)) {
    post.likes = post.likes.filter(name => name !== currentUser);
  } else {
    post.likes.push(currentUser);
  }

  saveData();
  renderPosts();
}

function commentPost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  const comment = prompt("Write your comment:");
  if (!comment || !comment.trim()) return;

  post.comments.push({
    user: currentUser,
    text: comment.trim()
  });

  saveData();
  renderPosts();
}

// PROFILE

function renderProfile() {
  const myPosts = posts.filter(p => p.user === currentUser);
  const followers = getFollowers(currentUser).length;
  const followingCount = getFollowing().length;

  document.getElementById("myPostCount").textContent = myPosts.length;
  document.getElementById("myFollowerCount").textContent = followers;
  document.getElementById("myFollowingCount").textContent = followingCount;

  document.getElementById("profilePosts").textContent = myPosts.length;
  document.getElementById("profileFollowers").textContent = followers;
  document.getElementById("profileFollowing").textContent = followingCount;

  document.getElementById("myPosts").innerHTML = myPosts.map(post => `
    <div class="card">
      <p>${escapeHTML(post.text)}</p>
      ${post.image ? `<img class="post-image" src="${post.image}" alt="Post image">` : ""}
      <small>${escapeHTML(post.date)}</small>
    </div>
  `).join("") || "<div class='card'>You haven't posted anything yet.</div>";
}

// SEARCH

function searchContent() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();

  if (!query) {
    showPage("homePage");
    return;
  }

  showPage("searchPage");

  const matchingUsers = users.filter(u =>
    u.name.toLowerCase().includes(query) && u.name !== currentUser
  );

  const matchingPosts = posts.filter(p =>
    p.text.toLowerCase().includes(query) ||
    p.user.toLowerCase().includes(query)
  );

  document.getElementById("searchResults").innerHTML = `
    <h3>People</h3>
    ${matchingUsers.map(u => `
      <div class="person-row">
        <span>👤 ${escapeHTML(u.name)}</span>
        <button onclick="toggleFollow('${escapeHTML(u.name)}');searchContent()">Follow / Unfollow</button>
      </div>
    `).join("") || "<p>No people found.</p>"}

    <h3 style="margin-top:20px">Posts</h3>
    ${matchingPosts.map(p => `
      <div class="comment">
        <b>${escapeHTML(p.user)}</b>
        <p>${escapeHTML(p.text)}</p>
      </div>
    `).join("") || "<p>No matching posts.</p>"}
  `;
}

// MESSAGES

function chatKey(friend) {
  return [currentUser, friend].sort().join("_");
}

function renderChatUsers() {
  const people = users.filter(u => u.name !== currentUser);

  document.getElementById("chatUsers").innerHTML = people.map(u => `
    <button class="chat-user" onclick="openChat('${escapeHTML(u.name)}')">
      👤 ${escapeHTML(u.name)}
    </button>
  `).join("") || "<p>No other users registered.</p>";
}

function openChat(friend) {
  selectedFriend = friend;
  document.getElementById("chatTitle").textContent = "Chat with " + friend;
  renderMessages();
}

function renderMessages() {
  if (!selectedFriend) return;

  const list = messages[chatKey(selectedFriend)] || [];
  const box = document.getElementById("chatMessages");

  box.innerHTML = list.map(m => `
    <div class="chat-message ${m.user === currentUser ? "mine" : ""}">
      <b>${escapeHTML(m.user)}</b><br>
      ${escapeHTML(m.text)}
    </div>
  `).join("") || "<p class='empty-text'>Start your conversation!</p>";

  box.scrollTop = box.scrollHeight;
}

document.getElementById("messageForm").addEventListener("submit", function(e) {
  e.preventDefault();

  if (!selectedFriend) return alert("Select a friend first");

  const input = document.getElementById("messageInput");
  const text = input.value.trim();

  if (!text) return;

  const key = chatKey(selectedFriend);
  messages[key] = messages[key] || [];

  messages[key].push({
    user: currentUser,
    text,
    time: new Date().toLocaleTimeString()
  });

  input.value = "";
  saveData();
  renderMessages();
});

// CALL OPTIONS

function startCall(type) {
  if (!selectedFriend) {
    return alert("Select a friend before starting a call.");
  }

  alert(
    type + " call with " + selectedFriend +
    ". This is a demo button. Real calls need WebRTC and a signaling server."
  );
}

// REELS

function uploadReel() {
  const file = document.getElementById("reelFile").files[0];

  if (!file) return alert("Select a video first");
  if (!file.type.startsWith("video/")) return alert("Choose a video file");
  if (file.size > 5 * 1024 * 1024) {
    return alert("Choose a video smaller than 5 MB for this demo");
  }

  const reader = new FileReader();

  reader.onload = e => {
    reels.unshift({
      id: Date.now(),
      user: currentUser,
      video: e.target.result,
      likes: [],
      comments: [],
      views: 0,
      seenBy: []
    });

    saveData();
    renderReels();
    document.getElementById("reelFile").value = "";
  };

  reader.readAsDataURL(file);
}

function renderReels() {
  const feed = document.getElementById("reelFeed");

  feed.innerHTML = reels.map(reel => `
    <div class="card reel-card">
      <h3>👤 ${escapeHTML(reel.user)}</h3>

      <video class="reel-video" controls playsinline
        src="${reel.video}"
        onplay="viewReel(${reel.id})">
      </video>

      <div class="reel-actions">
        <button onclick="likeReel(${reel.id})">
          ❤️ ${reel.likes.length} Likes
        </button>

        <button onclick="commentReel(${reel.id})">
          💬 ${reel.comments.length} Comments
        </button>

        <span>👁️ ${reel.views} Views</span>
      </div>

      <div>
        ${reel.comments.map(c => `
          <div class="comment">
            <b>${escapeHTML(c.user)}:</b> ${escapeHTML(c.text)}
          </div>
        `).join("")}
      </div>
    </div>
  `).join("") || "<div class='card empty-text'>No reels yet. Upload your first reel!</div>";
}

function viewReel(id) {
  const reel = reels.find(r => r.id === id);
  if (!reel) return;

  reel.seenBy = reel.seenBy || [];

  if (!reel.seenBy.includes(currentUser)) {
    reel.seenBy.push(currentUser);
    reel.views++;
    saveData();
    renderReels();
  }
}

function likeReel(id) {
  const reel = reels.find(r => r.id === id);
  if (!reel) return;

  if (reel.likes.includes(currentUser)) {
    reel.likes = reel.likes.filter(name => name !== currentUser);
  } else {
    reel.likes.push(currentUser);
  }

  saveData();
  renderReels();
}

function commentReel(id) {
  const reel = reels.find(r => r.id === id);
  if (!reel) return;

  const comment = prompt("Write your comment:");
  if (!comment || !comment.trim()) return;

  reel.comments.push({
    user: currentUser,
    text: comment.trim()
  });

  saveData();
  renderReels();
}

// START APP

if (currentUser && users.some(u => u.name === currentUser)) {
  startApp();
}
