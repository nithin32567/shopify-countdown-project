import { useState, useEffect, useCallback } from "react";
import {
  Page,
  Layout,
  Card,
  Button,
  Banner,
  Text,
  BlockStack,
  InlineStack,
  Box,
  Badge,
  Modal,
  FormLayout,
  TextField,
  Select,
  IndexTable,
  EmptyState,
  Spinner,
  Tooltip,
  Divider,
} from "@shopify/polaris";
import {
  DeleteIcon,
  EditIcon,
  PlusIcon,
  ClockIcon,
  CheckIcon,
} from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";

export default function HomePage() {
  // ─── State ───────────────────────────────────────────
  const [timers, setTimers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTimer, setEditingTimer] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // ─── Form Fields ─────────────────────────────────────  
  const [timerName, setTimerName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [promotionDescription, setPromotionDescription] = useState("");
  const [timerColor, setTimerColor] = useState("#FF5733");
  const [timerSize, setTimerSize] = useState("Medium");
  const [timerPosition, setTimerPosition] = useState("Top");
  const [urgencyNotification, setUrgencyNotification] = useState("None");
  const [productId, setProductId] = useState(null);
  const [productTitle, setProductTitle] = useState("");

  // ─── Form Validation ─────────────────────────────────
  const [errors, setErrors] = useState({});

  // ─── Fetch Timers ────────────────────────────────────
  const fetchTimers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/timers");
      if (response.ok) {
        const data = await response.json();
        setTimers(data);
      }
    } catch (err) {
      console.error("Error fetching timers:", err);
      setToastMsg({ error: true, content: "Failed to load timers." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimers();
  }, [fetchTimers]);

  // Auto-dismiss toast
  useEffect(() => {
    if (toastMsg) {
      const timeout = setTimeout(() => setToastMsg(null), 4000);
      return () => clearTimeout(timeout);
    }
  }, [toastMsg]);

  // ─── Form Helpers ────────────────────────────────────
  const resetForm = () => {
    setTimerName("");
    setStartDate("");
    setEndDate("");
    setPromotionDescription("");
    setTimerColor("#FF5733");
    setTimerSize("Medium");
    setTimerPosition("Top");
    setUrgencyNotification("None");
    setProductId(null);
    setProductTitle("");
    setEditingTimer(null);
    setErrors({});
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (timer) => {
    setEditingTimer(timer);
    setTimerName(timer.timerName);
    setStartDate(formatDateForInput(timer.startDate));
    setEndDate(formatDateForInput(timer.endDate));
    setPromotionDescription(timer.promotionDescription || "");
    setTimerColor(timer.timerColor || "#FF5733");
    setTimerSize(timer.timerSize || "Medium");
    setTimerPosition(timer.timerPosition || "Top");
    setUrgencyNotification(timer.urgencyNotification || "None");
    setProductId(timer.productId || null);
    setProductTitle(timer.productTitle || "");
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const formatDateForInput = (isoDate) => {
    if (!isoDate) return "";
    const d = new Date(isoDate);
    return d.toISOString().slice(0, 16);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!timerName.trim()) newErrors.timerName = "Timer name is required";
    if (!startDate) newErrors.startDate = "Start date is required";
    if (!endDate) newErrors.endDate = "End date is required";
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      newErrors.endDate = "End date must be after start date";
    }
    if (timerColor && !/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(timerColor)) {
      newErrors.timerColor = "Must be a valid hex color (e.g. #FF5733)";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ─── API Handlers ────────────────────────────────────
  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    const payload = {
      timerName,
      startDate,
      endDate,
      promotionDescription,
      timerColor,
      timerSize,
      timerPosition,
      urgencyNotification,
      productId,
      productTitle,
    };

    try {
      const url = editingTimer ? `/api/timers/${editingTimer._id}` : "/api/timers";
      const method = editingTimer ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setToastMsg({
          error: false,
          content: editingTimer ? "Timer updated successfully! ✅" : "Timer created successfully! 🎉",
        });
        closeModal();
        fetchTimers();
      } else {
        const err = await response.json();
        setToastMsg({ error: true, content: err.error || "Failed to save timer." });
      }
    } catch (err) {
      setToastMsg({ error: true, content: "Network error. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`/api/timers/${id}`, { method: "DELETE" });
      if (response.ok) {
        setToastMsg({ error: false, content: "Timer deleted. 🗑️" });
        fetchTimers();
      }
    } catch (err) {
      setToastMsg({ error: true, content: "Failed to delete timer." });
    }
    setDeleteConfirmId(null);
  };

  const handleToggle = async (timer) => {
    try {
      const response = await fetch(`/api/timers/${timer._id}/toggle`, { method: "PATCH" });
      if (response.ok) {
        setToastMsg({
          error: false,
          content: `Timer "${timer.timerName}" ${timer.isActive ? "deactivated" : "activated"}.`,
        });
        fetchTimers();
      }
    } catch (err) {
      setToastMsg({ error: true, content: "Failed to toggle timer." });
    }
  };

  // ─── Status Badge Helper ─────────────────────────────
  const getStatusBadge = (timer) => {
    const now = new Date();
    const start = new Date(timer.startDate);
    const end = new Date(timer.endDate);

    if (!timer.isActive) return <Badge status="new">Disabled</Badge>;
    if (now < start) return <Badge status="info">Scheduled</Badge>;
    if (now >= start && now <= end) return <Badge status="success">Active</Badge>;
    return <Badge status="warning">Expired</Badge>;
  };

  const formatDate = (isoDate) => {
    return new Date(isoDate).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ─── Size Options ─────────────────────────────────────
  const sizeOptions = [
    { label: "Small", value: "Small" },
    { label: "Medium", value: "Medium" },
    { label: "Large", value: "Large" },
  ];

  const positionOptions = [
    { label: "Top", value: "Top" },
    { label: "Bottom", value: "Bottom" },
  ];

  const urgencyOptions = [
    { label: "None", value: "None" },
    { label: "Color pulse", value: "Color pulse" },
  ];

  // ─── Timer Table Rows ────────────────────────────────
  const rowMarkup = timers.map((timer, index) => (
    <IndexTable.Row id={timer._id} key={timer._id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold">
          {timer.timerName}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{formatDate(timer.startDate)}</IndexTable.Cell>
      <IndexTable.Cell>{formatDate(timer.endDate)}</IndexTable.Cell>
      <IndexTable.Cell>
        <div
          style={{
            width: "24px",
            height: "24px",
            borderRadius: "6px",
            backgroundColor: timer.timerColor,
            border: "2px solid #e1e3e5",
            display: "inline-block",
          }}
        />
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge>{timer.timerSize}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge>{timer.timerPosition}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {timer.productId ? (
          <Tooltip content={timer.productTitle}>
            <Badge status="info">Specific Product</Badge>
          </Tooltip>
        ) : (
          <Badge>Global</Badge>
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>{getStatusBadge(timer)}</IndexTable.Cell>
      <IndexTable.Cell>
        <InlineStack gap="200" align="center">
          <Tooltip content="Edit timer">
            <Button
              icon={EditIcon}
              plain
              onClick={() => openEditModal(timer)}
              accessibilityLabel={`Edit ${timer.timerName}`}
            />
          </Tooltip>
          <Tooltip content={timer.isActive ? "Deactivate" : "Activate"}>
            <Button
              icon={CheckIcon}
              plain
              onClick={() => handleToggle(timer)}
              accessibilityLabel={`Toggle ${timer.timerName}`}
            />
          </Tooltip>
          <Tooltip content="Delete timer">
            <Button
              icon={DeleteIcon}
              plain
              destructive
              onClick={() => setDeleteConfirmId(timer._id)}
              accessibilityLabel={`Delete ${timer.timerName}`}
            />
          </Tooltip>
        </InlineStack>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  // ─── Render ──────────────────────────────────────────
  return (
    <Page
      title="Countdown Timer Manager"
      subtitle="Create and manage countdown timers for your storefront"
      primaryAction={
        <Button variant="primary" icon={PlusIcon} onClick={openCreateModal}>
          Create New Timer
        </Button>
      }
    >
      <TitleBar title="Countdown Timer Manager" />

      <BlockStack gap="400">
        {/* Getting Started Banner */}
        <Banner
          title="Enable the Countdown Timer on your Store"
          action={{
            content: "Customize Theme",
            onAction: () => {
              const shop = new URLSearchParams(window.location.search).get("shop");
              window.open(`https://${shop}/admin/themes/current/editor?context=apps`, "_blank");
            },
          }}
          tone="info"
        >
          <p>
            To show timers on your storefront, you must enable the <strong>Countdown Timer</strong> app embed in your Shopify Theme Editor.
            Click "Customize Theme" above, then look for "App embeds" in the sidebar.
          </p>
        </Banner>

        {/* Toast Banner */}
        {toastMsg && (
          <Banner
            status={toastMsg.error ? "critical" : "success"}
            onDismiss={() => setToastMsg(null)}
          >
            {toastMsg.content}
          </Banner>
        )}

        {/* Dashboard Stats */}
        <Layout>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text variant="headingSm" as="h3">Total Timers</Text>
                <Text variant="headingXl" as="p" fontWeight="bold">
                  {timers.length}
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text variant="headingSm" as="h3">Active Now</Text>
                <Text variant="headingXl" as="p" fontWeight="bold">
                  {timers.filter((t) => {
                    const now = new Date();
                    return t.isActive && new Date(t.startDate) <= now && new Date(t.endDate) >= now;
                  }).length}
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text variant="headingSm" as="h3">Scheduled</Text>
                <Text variant="headingXl" as="p" fontWeight="bold">
                  {timers.filter((t) => t.isActive && new Date(t.startDate) > new Date()).length}
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Timer Table */}
        <Layout>
          <Layout.Section>
            <Card padding="0">
              {loading ? (
                <Box padding="800">
                  <InlineStack align="center">
                    <Spinner accessibilityLabel="Loading timers" size="large" />
                  </InlineStack>
                </Box>
              ) : timers.length === 0 ? (
                <EmptyState
                  heading="No timers yet"
                  action={{
                    content: "Create your first timer",
                    onAction: openCreateModal,
                  }}
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>
                    Create countdown timers to add urgency to your promotions
                    and drive more sales.
                  </p>
                </EmptyState>
              ) : (
                <IndexTable
                  resourceName={{ singular: "timer", plural: "timers" }}
                  itemCount={timers.length}
                  headings={[
                    { title: "Timer Name" },
                    { title: "Start Date" },
                    { title: "End Date" },
                    { title: "Color" },
                    { title: "Size" },
                    { title: "Position" },
                    { title: "Target" },
                    { title: "Status" },
                    { title: "Actions" },
                  ]}
                  selectable={false}
                >
                  {rowMarkup}
                </IndexTable>
              )}
            </Card>
          </Layout.Section>
        </Layout>

        {/* ─── Create / Edit Timer Modal ─────────────────── */}
        <Modal
          open={modalOpen}
          onClose={closeModal}
          title={editingTimer ? "Edit Timer" : "Create New Timer"}
          primaryAction={{
            content: editingTimer ? "Update Timer" : "Create Timer",
            onAction: handleSubmit,
            loading: submitting,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: closeModal,
            },
          ]}
          large
        >
          <Modal.Section>
            <FormLayout>
              {/* Timer Name */}
              <TextField
                label="Timer Name"
                value={timerName}
                onChange={setTimerName}
                autoComplete="off"
                placeholder="e.g. Flash Sale Countdown"
                error={errors.timerName}
                requiredIndicator
                helpText="A descriptive name for your countdown timer"
              />

              {/* Date Range */}
              <FormLayout.Group>
                <TextField
                  label="Start Date"
                  type="datetime-local"
                  value={startDate}
                  onChange={setStartDate}
                  autoComplete="off"
                  error={errors.startDate}
                  requiredIndicator
                />
                <TextField
                  label="End Date"
                  type="datetime-local"
                  value={endDate}
                  onChange={setEndDate}
                  autoComplete="off"
                  error={errors.endDate}
                  requiredIndicator
                />
              </FormLayout.Group>

              {/* Promotion Description */}
              <TextField
                label="Promotion Description"
                value={promotionDescription}
                onChange={setPromotionDescription}
                autoComplete="off"
                placeholder="e.g. Get 50% off on all summer items!"
                multiline={3}
                helpText="This message will be shown alongside the timer on your storefront"
              />

              <Divider />

              {/* Target Selection */}
              <Text variant="headingSm" as="h3">
                Display Target
              </Text>
              <BlockStack gap="200">
                <Text variant="bodyMd" as="p">
                  Choose where this timer should appear. Global timers appear on all pages. Product-specific timers only appear on their assigned product page.
                </Text>
                <InlineStack gap="300" align="start" blockAlign="center">
                  <Button
                    onClick={async () => {
                      const selected = await window.shopify.resourcePicker({
                        type: 'product',
                        multiple: false,
                      });
                      if (selected && selected.length > 0) {
                        const product = selected[0];
                        setProductId(product.id);
                        setProductTitle(product.title);
                      }
                    }}
                  >
                    {productId ? "Change Product" : "Select Specific Product"}
                  </Button>
                  {productId && (
                    <Button variant="plain" destructive onClick={() => {
                      setProductId(null);
                      setProductTitle("");
                    }}>
                      Clear Selection (Make Global)
                    </Button>
                  )}
                </InlineStack>
                {productId && (
                  <Box padding="200" background="bg-surface-secondary" borderRadius="200">
                    <InlineStack gap="200" align="start">
                      <Text fontWeight="bold">Selected Product:</Text>
                      <Text>{productTitle}</Text>
                      <Text variant="bodySm" tone="subdued">({productId})</Text>
                    </InlineStack>
                  </Box>
                )}
              </BlockStack>

              <Divider />

              {/* Appearance Section */}
              <Text variant="headingSm" as="h3">
                Appearance Settings
              </Text>

              {/* Timer Color */}
              <InlineStack gap="400" align="start" blockAlign="end">
                <Box width="120px">
                  <TextField
                    label="Timer Color"
                    value={timerColor}
                    onChange={setTimerColor}
                    autoComplete="off"
                    placeholder="#FF5733"
                    error={errors.timerColor}
                    helpText="Hex color code"
                    connectedLeft={
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          backgroundColor: timerColor,
                          border: "2px solid #c9cccf",
                          cursor: "pointer",
                        }}
                      />
                    }
                  />
                </Box>
                <Box>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="color"
                      value={timerColor}
                      onChange={(e) => setTimerColor(e.target.value)}
                      style={{
                        width: "40px",
                        height: "40px",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        padding: "0",
                      }}
                    />
                    <Text variant="bodySm">
                      Pick a color
                    </Text>
                  </label>
                </Box>
              </InlineStack>

              <FormLayout.Group>
                {/* Timer Size */}
                <Select
                  label="Timer Size"
                  options={sizeOptions}
                  value={timerSize}
                  onChange={setTimerSize}
                  helpText="Controls the size of the countdown display"
                />

                {/* Timer Position */}
                <Select
                  label="Timer Position"
                  options={positionOptions}
                  value={timerPosition}
                  onChange={setTimerPosition}
                  helpText="Where the timer appears on the page"
                />
              </FormLayout.Group>

              <Divider />

              {/* Urgency Settings */}
              <Text variant="headingSm" as="h3">
                Urgency Settings
              </Text>

              <Select
                label="Urgency Notification"
                options={urgencyOptions}
                value={urgencyNotification}
                onChange={setUrgencyNotification}
                helpText="'Color pulse' applies a pulsing animation when less than 5 minutes remain"
              />

              {urgencyNotification === "Color pulse" && (
                <Banner status="info">
                  <p>
                    When fewer than 5 minutes remain, the timer will display a
                    pulsing color animation to create urgency for your customers.
                  </p>
                </Banner>
              )}
            </FormLayout>
          </Modal.Section>

          {/* Live Preview */}
          <Modal.Section>
            <Text variant="headingSm" as="h3">
              Live Preview
            </Text>
            <Box paddingBlockStart="300">
              <TimerPreview
                timerName={timerName || "Flash Sale Countdown"}
                timerColor={timerColor}
                timerSize={timerSize}
                promotionDescription={promotionDescription}
                urgencyNotification={urgencyNotification}
              />
            </Box>
          </Modal.Section>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          open={!!deleteConfirmId}
          onClose={() => setDeleteConfirmId(null)}
          title="Delete Timer?"
          primaryAction={{
            content: "Delete",
            destructive: true,
            onAction: () => handleDelete(deleteConfirmId),
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setDeleteConfirmId(null),
            },
          ]}
        >
          <Modal.Section>
            <Text>
              Are you sure you want to delete this timer? This action cannot be
              undone.
            </Text>
          </Modal.Section>
        </Modal>
      </BlockStack>
    </Page>
  );
}

// ─── Timer Preview Component ───────────────────────────
function TimerPreview({ timerName, timerColor, timerSize, promotionDescription, urgencyNotification }) {
  const sizeStyles = {
    Small: { fontSize: "14px", padding: "10px 16px", countdownSize: "22px", unitBoxSize: "48px" },
    Medium: { fontSize: "16px", padding: "14px 22px", countdownSize: "28px", unitBoxSize: "60px" },
    Large: { fontSize: "18px", padding: "18px 28px", countdownSize: "36px", unitBoxSize: "72px" },
  };

  const style = sizeStyles[timerSize] || sizeStyles["Medium"];
  const isUrgent = urgencyNotification === "Color pulse";

  // Helper to adjust color for gradient
  const adjustColor = (hex, amount) => {
    let color = hex.replace("#", "");
    if (color.length === 3) color = color[0] + color[0] + color[1] + color[1] + color[2] + color[2];
    const num = parseInt(color, 16);
    let r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
    let g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
    let b = Math.min(255, Math.max(0, (num & 0xff) + amount));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  const unitBoxStyle = {
    background: "rgba(255,255,255,0.12)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "12px",
    padding: "8px 4px",
    minWidth: style.unitBoxSize,
    textAlign: "center",
    boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
  };

  return (
    <div
      style={{
        background: `linear-gradient(145deg, ${timerColor}, ${adjustColor(timerColor, -40)})`,
        color: "#ffffff",
        padding: style.padding,
        borderRadius: "16px",
        textAlign: "center",
        fontFamily: "'Inter', -apple-system, sans-serif",
        animation: isUrgent ? "pulse-preview 1.5s infinite" : "none",
        boxShadow: "0 10px 30px rgba(0,0,0,0.2), inset 0 1px 1px rgba(255,255,255,0.2)",
        border: "1px solid rgba(255,255,255,0.1)",
        position: "relative",
        overflow: "hidden",
        maxWidth: "600px",
        margin: "0 auto"
      }}
    >
      <style>
        {`
          @keyframes pulse-preview {
            0% { transform: scale(1); box-shadow: 0 10px 30px rgba(0,0,0,0.2); filter: brightness(1); }
            50% { transform: scale(1.01); box-shadow: 0 10px 40px rgba(0,0,0,0.3); filter: brightness(1.1); }
            100% { transform: scale(1); box-shadow: 0 10px 30px rgba(0,0,0,0.2); filter: brightness(1); }
          }
        `}
      </style>

      <div style={{
        fontSize: style.fontSize,
        fontWeight: "700",
        textTransform: "uppercase",
        letterSpacing: "2px",
        opacity: 0.95,
        marginBottom: "4px",
        textShadow: "0 2px 4px rgba(0,0,0,0.1)"
      }}>Hurry! Limited Time Offer</div>

      {promotionDescription && (
        <p style={{ margin: "0 0 12px 0", fontSize: style.fontSize, opacity: 0.9, fontWeight: "400", lineHeight: "1.4" }}>
          {promotionDescription}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px", margin: "12px 0" }}>
        <div style={unitBoxStyle}>
          <div style={{ fontSize: style.countdownSize, fontWeight: "800", lineHeight: "1" }}>02</div>
          <div style={{ fontSize: "10px", textTransform: "uppercase", opacity: 0.7, fontWeight: "700", marginTop: "4px" }}>DAYS</div>
        </div>
        <span style={{ fontSize: style.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
        <div style={unitBoxStyle}>
          <div style={{ fontSize: style.countdownSize, fontWeight: "800", lineHeight: "1" }}>14</div>
          <div style={{ fontSize: "10px", textTransform: "uppercase", opacity: 0.7, fontWeight: "700", marginTop: "4px" }}>HRS</div>
        </div>
        <span style={{ fontSize: style.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
        <div style={unitBoxStyle}>
          <div style={{ fontSize: style.countdownSize, fontWeight: "800", lineHeight: "1" }}>35</div>
          <div style={{ fontSize: "10px", textTransform: "uppercase", opacity: 0.7, fontWeight: "700", marginTop: "4px" }}>MIN</div>
        </div>
        <span style={{ fontSize: style.countdownSize, fontWeight: 300, opacity: 0.5, marginTop: "-10px" }}>:</span>
        <div style={unitBoxStyle}>
          <div style={{ fontSize: style.countdownSize, fontWeight: "800", lineHeight: "1" }}>22</div>
          <div style={{ fontSize: "10px", textTransform: "uppercase", opacity: 0.7, fontWeight: "700", marginTop: "4px" }}>SEC</div>
        </div>
      </div>

      <div style={{ marginTop: "8px", fontSize: style.fontSize, fontWeight: "600", opacity: 0.8, letterSpacing: "0.5px" }}>
        {timerName || "Flash Sale Countdown"}
      </div>
    </div>
  );
}