import "dotenv/config";
import fs from "fs";
import path from "path";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { storageConfig } from "../config/storage.js";
import app from "../server.js";
import User from "../models/User.js";
import Complaint from "../models/Complaint.js";
import generateToken from "../utils/generateToken.js";

let server;
let baseUrl;
const testRunId = Date.now();
const createdUserIds = [];
const createdComplaintIds = [];
const createdUploadPaths = [];

const makeEmail = (prefix) => `${prefix}_${testRunId}@lakeguard.test.local`;

before(async () => {
  await connectDB();
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  for (const filePath of createdUploadPaths) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  if (createdComplaintIds.length > 0) {
    await Complaint.deleteMany({ _id: { $in: createdComplaintIds } });
  }
  if (createdUserIds.length > 0) {
    await User.deleteMany({ _id: { $in: createdUserIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test("LakeGuard Bengaluru Backend API Integration Suite", async (t) => {
  const citizenEmail = makeEmail("citizen1");
  const citizen2Email = makeEmail("citizen2");
  let citizenUser = null;
  let citizenToken = "";
  let citizen2Token = "";
  let officialUser = null;
  let officialToken = "";
  let adminUser = null;
  let adminToken = "";
  let complaintId = "";

  await t.test("Health endpoint, CORS policy, and 404 route handler work", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:5173");
    assert.equal(body.success, true);
    assert.equal(body.data.status, "ok");
    assert.equal(body.data.database, "connected");

    const badCorsRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://unauthorized.example" },
    });
    assert.equal(badCorsRes.status, 403);

    const notFoundRes = await fetch(`${baseUrl}/api/nonexistent-route`);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundBody.success, false);
  });

  await t.test("1. Successful citizen registration (ignores client-supplied role)", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Citizen",
        email: citizenEmail,
        password: "Password123",
        role: "admin",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, "citizen");
    assert.equal("password" in body.data.user, false);
    citizenUser = body.data.user;
    createdUserIds.push(citizenUser._id);
  });

  await t.test("2. Duplicate email registration returns 409", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Citizen Duplicate",
        email: citizenEmail,
        password: "Password123",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 409);
    assert.equal(body.success, false);
  });

  await t.test("3. Successful login returns JWT and omits password", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: citizenEmail,
        password: "Password123",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal("password" in body.data.user, false);
    citizenToken = body.data.token;
  });

  await t.test("4. Incorrect password login returns 401", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: citizenEmail,
        password: "WrongPassword999",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.success, false);
  });

  await t.test("5. Accessing protected routes without JWT returns 401 and /api/auth/me succeeds with valid JWT", async () => {
    const meUnauth = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meUnauth.status, 401);

    const complaintsRes = await fetch(`${baseUrl}/api/complaints/my`);
    assert.equal(complaintsRes.status, 401);

    const meAuth = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    const meBody = await meAuth.json();
    assert.equal(meAuth.status, 200);
    assert.equal(meBody.success, true);
    assert.equal(meBody.data.user.email, citizenEmail);
    assert.equal(meBody.data.user.role, "citizen");
    assert.equal("password" in meBody.data.user, false);
  });

  let official2Token = "";

  await t.test("Setup second citizen, two officials, and admin accounts", async () => {
    const [c2, off, off2, adm] = await User.create([
      {
        name: "Citizen Two",
        email: citizen2Email,
        password: "Password123",
        role: "citizen",
      },
      {
        name: "Lake Official",
        email: makeEmail("official1"),
        password: "Password123",
        role: "official",
      },
      {
        name: "Lake Official Two",
        email: makeEmail("official2"),
        password: "Password123",
        role: "official",
      },
      {
        name: "Lake Admin",
        email: makeEmail("admin"),
        password: "Password123",
        role: "admin",
      },
    ]);
    createdUserIds.push(c2._id, off._id, off2._id, adm._id);
    officialUser = off;
    adminUser = adm;
    citizen2Token = generateToken(c2);
    officialToken = generateToken(off);
    official2Token = generateToken(off2);
    adminToken = generateToken(adm);
    assert.ok(citizen2Token && officialToken && official2Token && adminToken);
  });

  await t.test("6. Citizen and Official accessing admin APIs return 403", async () => {
    const citizenStatsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(citizenStatsRes.status, 403);

    const officialUsersRes = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Authorization: `Bearer ${officialToken}` },
    });
    assert.equal(officialUsersRes.status, 403);
  });

  await t.test("7. Citizen complaint submission via JSON returns 201", async () => {
    const res = await fetch(`${baseUrl}/api/complaints`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        lakeName: "Bellandur Lake",
        category: "Sewage discharge",
        description: "Untreated sewage entering near the south inlet channel",
        location: "Bellandur South Gate, Bengaluru",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.complaint.status, "Pending");
    complaintId = body.data.complaint._id;
    createdComplaintIds.push(complaintId);
  });

  await t.test("Complaint submission with valid PNG image upload succeeds and serves file", async () => {
    const form = new FormData();
    form.append("lakeName", "Ulsoor Lake");
    form.append("category", "Plastic and solid waste");
    form.append(
      "description",
      "Floating plastic waste accumulated near the eastern shore"
    );
    form.append("location", "Ulsoor East Bund, Bengaluru");

    // Minimal valid 1x1 PNG header bytes
    const pngBytes = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
      "hex"
    );
    form.append(
      "image",
      new Blob([pngBytes], { type: "image/png" }),
      "lake-evidence.png"
    );

    const res = await fetch(`${baseUrl}/api/complaints`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: form,
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.complaint.imageUrl.startsWith("/uploads/complaint-"));

    const uploadedFilename = path.basename(body.data.complaint.imageUrl);
    const diskPath = path.join(storageConfig.localUploadDir, uploadedFilename);
    createdUploadPaths.push(diskPath);
    createdComplaintIds.push(body.data.complaint._id);
    assert.equal(fs.existsSync(diskPath), true);

    const staticRes = await fetch(`${baseUrl}${body.data.complaint.imageUrl}`);
    assert.equal(staticRes.status, 200);
  });

  await t.test("Upload validation rejects invalid file types and oversized files", async () => {
    const badTypeForm = new FormData();
    badTypeForm.append("lakeName", "Hebbal Lake");
    badTypeForm.append("category", "Illegal dumping");
    badTypeForm.append(
      "description",
      "Construction debris dumped along the lake perimeter"
    );
    badTypeForm.append("location", "Hebbal Ring Road");
    badTypeForm.append(
      "image",
      new Blob(["not an image"], { type: "text/plain" }),
      "notes.txt"
    );

    const badTypeRes = await fetch(`${baseUrl}/api/complaints`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: badTypeForm,
    });
    const badTypeBody = await badTypeRes.json();
    assert.equal(badTypeRes.status, 400);
    assert.equal(badTypeBody.success, false);

    const oversizedForm = new FormData();
    oversizedForm.append("lakeName", "Hebbal Lake");
    oversizedForm.append("category", "Illegal dumping");
    oversizedForm.append(
      "description",
      "Construction debris dumped along the lake perimeter"
    );
    oversizedForm.append("location", "Hebbal Ring Road");
    const bigBuffer = Buffer.alloc(storageConfig.maxFileSizeBytes + 1024, 0);
    oversizedForm.append(
      "image",
      new Blob([bigBuffer], { type: "image/png" }),
      "too-big.png"
    );

    const oversizedRes = await fetch(`${baseUrl}/api/complaints`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: oversizedForm,
    });
    const oversizedBody = await oversizedRes.json();
    assert.equal(oversizedRes.status, 400);
    assert.equal(oversizedBody.success, false);
  });

  await t.test("Validation & error handling for invalid JSON, ObjectId, and category", async () => {
    const malformedRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(malformedRes.status, 400);

    const badIdRes = await fetch(`${baseUrl}/api/complaints/not-an-object-id`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(badIdRes.status, 400);

    const badCatRes = await fetch(`${baseUrl}/api/complaints`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        lakeName: "Varthur Lake",
        category: "Invalid Category",
        description: "Valid description with enough length",
        location: "Varthur Main Gate",
      }),
    });
    assert.equal(badCatRes.status, 400);
  });

  await t.test("8. Citizen views own complaints (with status filter), single detail (200/404), and isolation (403)", async () => {
    const myRes = await fetch(`${baseUrl}/api/complaints/my?status=Pending`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    const myBody = await myRes.json();
    assert.equal(myRes.status, 200);
    assert.equal(myBody.data.complaints.length, 2);

    const ownerDetailRes = await fetch(`${baseUrl}/api/complaints/${complaintId}`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    const ownerDetailBody = await ownerDetailRes.json();
    assert.equal(ownerDetailRes.status, 200);
    assert.equal(ownerDetailBody.data.complaint._id, complaintId);

    const otherRes = await fetch(`${baseUrl}/api/complaints/${complaintId}`, {
      headers: { Authorization: `Bearer ${citizen2Token}` },
    });
    assert.equal(otherRes.status, 403);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await fetch(`${baseUrl}/api/complaints/${missingId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(notFoundRes.status, 404);
  });

  await t.test("9. Citizen blocked from /api/complaints, status update, and assign (403)", async () => {
    const listRes = await fetch(`${baseUrl}/api/complaints`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(listRes.status, 403);

    const statusRes = await fetch(`${baseUrl}/api/complaints/${complaintId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({ status: "Resolved" }),
    });
    const statusBody = await statusRes.json();
    assert.equal(statusRes.status, 403);
    assert.equal(statusBody.success, false);

    const officialAssignRes = await fetch(
      `${baseUrl}/api/complaints/${complaintId}/assign`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${officialToken}`,
        },
        body: JSON.stringify({ assignedTo: officialUser._id.toString() }),
      }
    );
    assert.equal(officialAssignRes.status, 403);
  });

  await t.test("Admin assigns complaint to official (and rejects non-official assignee)", async () => {
    const badAssignRes = await fetch(
      `${baseUrl}/api/complaints/${complaintId}/assign`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ assignedTo: citizenUser._id }),
      }
    );
    assert.equal(badAssignRes.status, 400);

    const res = await fetch(`${baseUrl}/api/complaints/${complaintId}/assign`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ assignedTo: officialUser._id.toString() }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.data.complaint.assignedTo._id, officialUser._id.toString());
  });

  await t.test("10. Assigned official updates status/remarks; different official blocked (403); admin resolves", async () => {
    const res = await fetch(`${baseUrl}/api/complaints/${complaintId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${officialToken}`,
      },
      body: JSON.stringify({
        status: "In Progress",
        remarks: "BWSSB inspection scheduled at south inlet",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.data.complaint.status, "In Progress");
    assert.equal(
      body.data.complaint.remarks,
      "BWSSB inspection scheduled at south inlet"
    );

    const otherOfficialRes = await fetch(
      `${baseUrl}/api/complaints/${complaintId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${official2Token}`,
        },
        body: JSON.stringify({ status: "Resolved" }),
      }
    );
    assert.equal(otherOfficialRes.status, 403);

    const officialListRes = await fetch(
      `${baseUrl}/api/complaints?assignedToMe=true&status=In%20Progress&lakeName=Bellandur&category=Sewage%20discharge`,
      {
        headers: { Authorization: `Bearer ${officialToken}` },
      }
    );
    const officialListBody = await officialListRes.json();
    assert.equal(officialListRes.status, 200);
    assert.ok(officialListBody.data.complaints.some((c) => c._id === complaintId));

    const officialDetailRes = await fetch(
      `${baseUrl}/api/complaints/${complaintId}`,
      {
        headers: { Authorization: `Bearer ${officialToken}` },
      }
    );
    assert.equal(officialDetailRes.status, 200);
  });

  await t.test("11. Admin views all complaints, detail, and filters", async () => {
    const res = await fetch(`${baseUrl}/api/complaints`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.ok(body.data.complaints.some((c) => c._id === complaintId));

    const detailRes = await fetch(`${baseUrl}/api/complaints/${complaintId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(detailRes.status, 200);
  });

  await t.test("12. Admin retrieves dashboard statistics", async () => {
    const res = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.totalComplaints >= 2);
    assert.ok(body.data.totalUsers >= 4);
    assert.ok(body.data.complaintsByStatus["In Progress"] >= 1);
    assert.ok(body.data.complaintsByCategory["Sewage discharge"] >= 1);
    assert.ok(body.data.usersByRole.citizen >= 2);
    assert.ok(body.data.usersByRole.official >= 1);
    assert.ok(body.data.usersByRole.admin >= 1);
  });

  await t.test("Admin lists/searches users without passwords and updates user role", async () => {
    const searchRes = await fetch(
      `${baseUrl}/api/admin/users?search=${encodeURIComponent(citizen2Email)}`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.equal(searchBody.data.users.length, 1);

    const listRes = await fetch(`${baseUrl}/api/admin/users?role=citizen`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.ok(listBody.data.users.length >= 2);
    assert.ok(listBody.data.users.every((u) => !("password" in u)));

    const targetCitizen = listBody.data.users.find(
      (u) => u.email === citizen2Email
    );
    assert.ok(targetCitizen);

    const roleRes = await fetch(
      `${baseUrl}/api/admin/users/${targetCitizen._id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: "official" }),
      }
    );
    const roleBody = await roleRes.json();
    assert.equal(roleRes.status, 200);
    assert.equal(roleBody.data.user.role, "official");

    const selfDemoteRes = await fetch(
      `${baseUrl}/api/admin/users/${adminUser._id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: "citizen" }),
      }
    );
    assert.equal(selfDemoteRes.status, 400);
  });
});
