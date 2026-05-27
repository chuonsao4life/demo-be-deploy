const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "fe")));

const users = [];

function validateUser(payload, existingUserId = null) {
  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim();
  const age = Number(payload.age);

  if (name.length < 2) {
    return "Tên phải có ít nhất 2 ký tự";
  }

  if (!Number.isFinite(age) || age < 0) {
    return "Tuổi phải là số không âm";
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return "Email không hợp lệ";
  }

  const duplicateEmail = users.find(
    (user) =>
      user.email.toLowerCase() === email.toLowerCase() &&
      user._id !== existingUserId,
  );
  if (duplicateEmail) {
    return "Email đã tồn tại";
  }

  return null;
}

app.get("/api/users", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";
    const normalizedSearch = search.trim().toLowerCase();
    const filteredUsers = normalizedSearch
      ? users.filter((user) =>
          [user.name, user.email, user.address]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(normalizedSearch)),
        )
      : users;
    const skip = (page - 1) * limit;

    const paginatedUsers = filteredUsers.slice(skip, skip + limit);
    const total = filteredUsers.length;

    res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      data: paginatedUsers,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/users", async (req, res) => {
  try {
    const validationError = validateUser(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const newUser = {
      _id: crypto.randomUUID(),
      name: String(req.body.name).trim(),
      age: Number(req.body.age),
      email: String(req.body.email).trim(),
      address: String(req.body.address || "").trim(),
    };

    users.unshift(newUser);
    res.status(201).json({ message: "Thành công", data: newUser });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/users/:id", async (req, res) => {
  try {
    const validationError = validateUser(req.body, req.params.id);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const userIndex = users.findIndex((user) => user._id === req.params.id);
    if (userIndex === -1)
      return res.status(404).json({ error: "Không tìm thấy" });

    const updated = {
      ...users[userIndex],
      name: String(req.body.name).trim(),
      age: Number(req.body.age),
      email: String(req.body.email).trim(),
      address: String(req.body.address || "").trim(),
    };

    users[userIndex] = updated;
    res.json({ message: "Cập nhật thành công", data: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/users/:id", async (req, res) => {
  try {
    const userIndex = users.findIndex((user) => user._id === req.params.id);
    if (userIndex === -1)
      return res.status(404).json({ error: "Không tìm thấy" });

    users.splice(userIndex, 1);
    res.json({ message: "Đã xóa" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "fe", "index.html"));
});

const port = process.env.PORT || 3001;

app.listen(port, () => {
  console.log(`Backend running on port ${port}`);
});
