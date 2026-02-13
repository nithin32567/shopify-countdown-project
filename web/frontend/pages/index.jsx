import { useState } from "react";
import { Page, Layout, Card, FormLayout, TextField, Button, Banner, Text, BlockStack, Box, Checkbox } from "@shopify/polaris";
import { TitleBar, ResourcePicker } from "@shopify/app-bridge-react";


export default function HomePage() {
  const fetch = useAuthenticatedFetch();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [product, setProduct] = useState(null);
  const [title, setTitle] = useState("Flash Sale ends in:");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [urgencyEnabled, setUrgencyEnabled] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const handleProductSelection = (resources) => {
    setPickerOpen(false);
    const selected = resources.selection[0];
    setProduct({
      id: selected.id,
      title: selected.title,
      image: selected.images[0]?.originalSrc,
    });
  };

  const handleSubmit = async () => {
    if (!product || !startDate || !endDate) {
      setToastMsg({ error: true, content: "Fill in all fields please." });
      return;
    }
    try {
      const response = await fetch("/api/timers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          title,
          startDate,
          endDate,
          design: { textColor: "#ffffff", backgroundColor: "#000000" },
          urgency: { enabled: urgencyEnabled, message: "Hurry! Limited time.", thresholdMinutes: 10 }
        }),
      });
      if (response.ok) setToastMsg({ error: false, content: "Timer Saved! 🎉" });
    } catch (err) {
      setToastMsg({ error: true, content: "Error connecting to backend." });
    }
  };

  return (
    <Page narrowWidth>
      <TitleBar title="Timer Manager" />
      <ResourcePicker resourceType="Product" open={pickerOpen} onSelection={handleProductSelection} onCancel={() => setPickerOpen(false)} />
      <Layout>
        <Layout.Section>
          {toastMsg && <Box paddingBlockEnd="400"><Banner tone={toastMsg.error ? "critical" : "success"}>{toastMsg.content}</Banner></Box>}
          <Card sectioned>
            <FormLayout>
              <Box border="divider" padding="400" borderRadius="base">
                {product ? <Text fontWeight="bold">Target: {product.title}</Text> : <Button onClick={() => setPickerOpen(true)}>Select Product</Button>}
              </Box>
              <TextField label="Timer Headline" value={title} onChange={setTitle} autoComplete="off" />
              <FormLayout.Group>
                <TextField label="Start" type="datetime-local" value={startDate} onChange={setStartDate} autoComplete="off" />
                <TextField label="End" type="datetime-local" value={endDate} onChange={setEndDate} autoComplete="off" />
              </FormLayout.Group>
              <Checkbox label="Enable Urgency (Red Pulse)" checked={urgencyEnabled} onChange={setUrgencyEnabled} />
              <Button primary onClick={handleSubmit}>Save Timer</Button>
            </FormLayout>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}