
export const matchDonationsHandler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: "",
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const donations = body.donations;
    const requests = body.requests;

    if (!Array.isArray(donations) || !Array.isArray(requests)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          message: "Please provide donations and requests as arrays.",
        }),
      };
    }

    const availableDonations = donations.filter(
      (donation) => donation.status === "Available"
    );

    const pendingRequests = requests.filter(
      (request) => request.status === "Pending"
    );

    const matches = [];

    for (const donation of availableDonations) {
      for (const request of pendingRequests) {
        if (donation.type === request.type) {
          matches.push({
            donationId: donation.id,
            requestId: request.id,
            itemType: donation.type,
            donor: donation.giver,
            recipient: request.taker,
            donationQuantity: donation.quantity,
            requestedQuantity: request.quantity,
            pickupLocation: donation.pickupLocation,
            deliveryLocation: request.deliveryLocation,
          });
        }
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Matching completed successfully.",
        totalMatches: matches.length,
        matches,
      }),
    };
  } catch (error) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        message: "Invalid request body.",
      }),
    };
  }
};
