import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  ScrollView,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import MapViewDirections from "react-native-maps-directions";
import * as Location from "expo-location";
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, FontAwesome5, Feather, Ionicons } from '@expo/vector-icons';

import { databases } from "../../lib/appwrite";
import { Query } from "react-native-appwrite";
import ThemedText from "../../components/ThemedText";
import ThemedView from "../../components/ThemedView";
import Spacer from "../../components/Spacer";

// Import the separated styles
import { colors, commonStyles,gradients, spacing,styles } from "./styles/ClientScreenStyles";

const DATABASE_ID = "68c97c1700028d1fc92f";
const COLLECTION_ID = "books";
const GOOGLE_MAPS_API_KEY = "AIzaSyC8O-pG7KDEacOcGljnKXJm1HQYdkqkqQw";

const ClientScreen = () => {
  const [providers, setProviders] = useState([]);
  const [filteredProviders, setFilteredProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [view, setView] = useState("list");
  const [clientLocation, setClientLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationError, setLocationError] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);

  // Order state
  const [orderDetails, setOrderDetails] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [useCurrentLocation, setUseCurrentLocation] = useState(true);
  const [customAddress, setCustomAddress] = useState("");

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [orderSummary, setOrderSummary] = useState(null);

  // Fetch providers
  const fetchProviders = async () => {
    try {
      const res = await databases.listDocuments(DATABASE_ID, COLLECTION_ID, [
        Query.equal("isActive", true),
      ]);
      setProviders(res.documents);
      setFilteredProviders(res.documents);
      setLoading(false);
    } catch (err) {
      console.log("Error fetching providers:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  // Get current location
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationError(true);
        return null;
      }

      const loc = await Location.getCurrentPositionAsync({});
      return loc;
    } catch (err) {
      console.log("Error getting location:", err);
      setLocationError(true);
      return null;
    }
  };

  // Request location when showing directions
  const requestLocationAndShowMap = async () => {
    try {
      const loc = await getCurrentLocation();
      if (!loc) {
        Alert.alert(
          "Location Required",
          "Unable to use maps without location access."
        );
        return;
      }

      setClientLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      setView("map");
      setLocationError(false);
    } catch (err) {
      console.log("Error getting location:", err);
      setLocationError(true);
      Alert.alert("Ooops", "Unable to get your location. Maps cannot be used.");
    }
  };

  const calculateOrderTotal = () => {
    const basePrice = selectedProvider?.approximatePrice ? parseFloat(selectedProvider.approximatePrice) : 50;
    const qty = parseInt(quantity) || 1;
    return (basePrice * qty).toFixed(2);
  };

  const handlePlaceOrder = async () => {
    if (!orderDetails.trim()) {
      Alert.alert("Error", "Please enter order details");
      return;
    }

    let finalDeliveryAddress = deliveryAddress;

    // If using current location, get the address
    if (useCurrentLocation) {
      const loc = await getCurrentLocation();
      if (loc) {
        try {
          // Reverse geocode to get address from coordinates
          const addressResponse = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          
          if (addressResponse.length > 0) {
            const address = addressResponse[0];
            finalDeliveryAddress = `${address.street || ''} ${address.streetNumber || ''}, ${address.city || ''}, ${address.region || ''}`.trim();
          }
        } catch (error) {
          console.log("Error getting address:", error);
          Alert.alert("Error", "Could not get your current address. Please enter it manually.");
          return;
        }
      } else {
        Alert.alert("Error", "Could not get your location. Please enter delivery address manually.");
        return;
      }
    } else if (!customAddress.trim()) {
      Alert.alert("Error", "Please enter delivery address");
      return;
    } else {
      finalDeliveryAddress = customAddress;
    }

    const summary = {
      service: selectedProvider.service,
      company: selectedProvider.companyName,
      quantity: quantity,
      details: orderDetails,
      address: finalDeliveryAddress,
      total: calculateOrderTotal(),
      date: new Date().toLocaleDateString()
    };

    setOrderSummary(summary);
    setView("payment");
  };

  const handlePayment = async () => {
    if (!paymentMethod) {
      Alert.alert("Error", "Please select a payment method");
      return;
    }

    setPaymentProcessing(true);

    setTimeout(() => {
      setPaymentProcessing(false);
      Alert.alert(
        "Payment Successful!",
        `Your payment of $${orderSummary.total} for ${orderSummary.service} has been processed successfully via ${paymentMethod}.`,
        [
          {
            text: "Great!",
            onPress: () => {
              resetToProviders();
            },
          },
        ]
      );
    }, 2000);
  };

  const resetToProviders = () => {
    setSelectedProvider(null);
    setView("list");
    setRouteInfo(null);
    setOrderDetails("");
    setQuantity("1");
    setDeliveryAddress("");
    setCustomAddress("");
    setUseCurrentLocation(true);
    setPaymentMethod("");
    setOrderSummary(null);
  };

  if (loading) {
    return (
      <ThemedView style={commonStyles.container}>
        <LinearGradient colors={gradients.primary} style={commonStyles.headerGradient}>
          <View style={styles.headerContent}>
            <ThemedText style={styles.welcomeText}>Service Providers</ThemedText>
            <ThemedText style={styles.subWelcomeText}>Finding the best services for you...</ThemedText>
          </View>
        </LinearGradient>
        <ActivityIndicator size="large" style={styles.loader} color={colors.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={commonStyles.container}>
      {view === "map" && selectedProvider && clientLocation && !locationError ? (
        <View style={{ flex: 1 }}>
          {/* Header with back button */}
          <View style={styles.mapHeader}>
            <TouchableOpacity 
              style={styles.mapBackButton}
              onPress={() => setView("details")}
            >
              <MaterialIcons name="arrow-back" size={24} color="#fff" />
              <Text style={styles.mapBackText}>Back to Details</Text>
            </TouchableOpacity>
            <ThemedText style={styles.mapTitle}>Directions to {selectedProvider.service}</ThemedText>
          </View>

          {/* Full-width Map */}
          <View style={styles.fullScreenMapContainer}>
            <MapView
              style={styles.fullScreenMap}
              provider={PROVIDER_GOOGLE}
              initialRegion={{
                latitude: selectedProvider.latitude,
                longitude: selectedProvider.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }}
            >
              {/* Client Marker */}
              <Marker coordinate={clientLocation}>
                <View style={{ alignItems: "center" }}>
                  <Text style={{ fontWeight: "bold", color: "blue", fontSize: 12 }}>You</Text>
                  <View style={styles.clientDot} />
                </View>
              </Marker>

              {/* Provider Marker */}
              <Marker
                coordinate={{
                  latitude: selectedProvider.latitude,
                  longitude: selectedProvider.longitude,
                }}
              >
                <View style={{ alignItems: "center" }}>
                  <Text style={{ fontWeight: "bold", color: "red", fontSize: 12 }}>
                    {selectedProvider.service}
                  </Text>
                  <View style={styles.providerDot} />
                </View>
              </Marker>

              {/* Directions */}
              <MapViewDirections
                origin={clientLocation}
                destination={{
                  latitude: selectedProvider.latitude,
                  longitude: selectedProvider.longitude,
                }}
                apikey={GOOGLE_MAPS_API_KEY}
                strokeWidth={4}
                strokeColor="blue"
                onReady={(result) => {
                  setRouteInfo({
                    distance: result.distance,
                    duration: result.duration,
                  });
                }}
              />
            </MapView>

            {/* Distance + Time info */}
            {routeInfo && (
              <View style={styles.mapRouteInfoBox}>
                <View style={styles.routeInfoItem}>
                  <MaterialIcons name="distance" size={20} color={colors.primary} />
                  <Text style={styles.routeInfoText}>
                    Distance: {routeInfo.distance?.toFixed(2)} km
                  </Text>
                </View>
                <View style={styles.routeInfoItem}>
                  <MaterialIcons name="access-time" size={20} color={colors.primary} />
                  <Text style={styles.routeInfoText}>
                    Time: {Math.ceil(routeInfo.duration)} min
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={commonStyles.scrollContent}>
          {/* Header Section */}
          <LinearGradient colors={gradients.primary} style={commonStyles.headerGradient}>
            <View style={styles.headerContent}>
              <ThemedText style={styles.welcomeText}>
                {view === "list" ? "Service Providers" : 
                 view === "details" ? selectedProvider?.service :
                 view === "order" ? "Place Order" :
                 view === "payment" ? "Make Payment" :
                 "Service Map"}
              </ThemedText>
              <ThemedText style={styles.subWelcomeText}>
                {view === "list" ? "Discover amazing services" : 
                 view === "details" ? "Service details" :
                 view === "order" ? "Complete your order" :
                 view === "payment" ? "Secure payment" :
                 "Get directions"}
              </ThemedText>
            </View>
          </LinearGradient>

          <Spacer size={spacing.lg} />

          {/* List View */}
          {view === "list" && (
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="search" size={24} color={colors.primary} />
                <ThemedText style={commonStyles.sectionTitle}>Find Services</ThemedText>
              </View>

              <TextInput
                style={styles.searchInput}
                placeholder="Search by company or service..."
                placeholderTextColor={colors.textLight}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />

              <FlatList
                data={filteredProviders}
                keyExtractor={(item) => item.$id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.providerCard}
                    onPress={() => {
                      setSelectedProvider(item);
                      setView("details");
                    }}
                  >
                    <View style={styles.providerHeader}>
                      <View style={styles.providerIcon}>
                        <FontAwesome5 name="user-tie" size={20} color={colors.primary} />
                      </View>
                      <View style={styles.providerInfo}>
                        <Text style={styles.providerCompany}>{item.companyName}</Text>
                        <Text style={styles.providerName}>{item.service}</Text>
                        <Text style={styles.providerDetails} numberOfLines={2}>
                          {item.details}
                        </Text>
                      </View>
                      <MaterialIcons name="chevron-right" size={24} color={colors.textLight} />
                    </View>
                    {item.approximatePrice && (
                      <Text style={styles.providerPrice}>${item.approximatePrice}</Text>
                    )}
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* Details View */}
          {view === "details" && selectedProvider && (
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="info" size={24} color={colors.primary} />
                <ThemedText style={commonStyles.sectionTitle}>Service Details</ThemedText>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailCompany}>{selectedProvider.companyName}</Text>
                <Text style={styles.detailTitle}>{selectedProvider.service}</Text>
                <Text style={styles.detailDescription}>{selectedProvider.details}</Text>
                {selectedProvider.approximatePrice && (
                  <Text style={styles.detailPrice}>Approximate Price: ${selectedProvider.approximatePrice}</Text>
                )}
                {selectedProvider.location && (
                  <Text style={styles.detailLocation}>
                    <MaterialIcons name="location-on" size={14} color={colors.textLight} />
                    {selectedProvider.location}
                  </Text>
                )}
              </View>

              {/* Action Buttons */}
              <View style={styles.actionGrid}>
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={requestLocationAndShowMap}
                >
                  <Ionicons name="navigate" size={24} color="#23448bff" />
                  <Text style={[styles.actionText, { color: '#0e0101ff' }]}>Get Directions</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionButton} onPress={() => setView("order")}>
                  <MaterialIcons name="shopping-cart" size={24} color={colors.primary} />
                  <Text style={styles.actionText}>Order Now</Text>
                </TouchableOpacity>
              </View>

              {/* Back Button */}
              <TouchableOpacity style={styles.backButton} onPress={resetToProviders}>
                <MaterialIcons name="arrow-back" size={20} color="#fff" />
                <Text style={styles.backButtonText}>Back to Providers</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Order View */}
          {view === "order" && selectedProvider && (
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="shopping-cart" size={24} color={colors.primary} />
                <ThemedText style={commonStyles.sectionTitle}>Place Order</ThemedText>
              </View>

              <View style={styles.orderCard}>
                <Text style={styles.orderTitle}>Order for {selectedProvider.service}</Text>
                <Text style={styles.orderCompany}>by {selectedProvider.companyName}</Text>
                
                <Text style={styles.inputLabel}>Order Details</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  placeholder="Describe your requirements..."
                  placeholderTextColor={colors.textLight}
                  value={orderDetails}
                  onChangeText={setOrderDetails}
                />

                <Text style={styles.inputLabel}>Quantity</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="1"
                  placeholderTextColor={colors.textLight}
                  value={quantity}
                  onChangeText={setQuantity}
                />

                <Text style={styles.inputLabel}>Delivery Location</Text>
                
                {/* Location Selection */}
                <View style={styles.locationOptions}>
                  <TouchableOpacity 
                    style={styles.locationOption}
                    onPress={() => setUseCurrentLocation(true)}
                  >
                    <View style={styles.radioContainer}>
                      <View style={[styles.radio, useCurrentLocation && styles.radioSelected]}>
                        {useCurrentLocation && <View style={styles.radioInner} />}
                      </View>
                      <MaterialIcons name="my-location" size={20} color={colors.primary} />
                      <Text style={styles.locationOptionText}>Use Current Location</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.locationOption}
                    onPress={() => setUseCurrentLocation(false)}
                  >
                    <View style={styles.radioContainer}>
                      <View style={[styles.radio, !useCurrentLocation && styles.radioSelected]}>
                        {!useCurrentLocation && <View style={styles.radioInner} />}
                      </View>
                      <MaterialIcons name="location-on" size={20} color={colors.primary} />
                      <Text style={styles.locationOptionText}>Enter Custom Address</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {!useCurrentLocation && (
                  <TextInput
                    style={styles.textArea}
                    multiline
                    placeholder="Enter your full address..."
                    placeholderTextColor={colors.textLight}
                    value={customAddress}
                    onChangeText={setCustomAddress}
                  />
                )}

                <Text style={styles.totalText}>Total: ${calculateOrderTotal()}</Text>
              </View>

              <View style={styles.orderActions}>
                <TouchableOpacity style={styles.confirmButton} onPress={handlePlaceOrder}>
                  <Text style={styles.confirmButtonText}>Proceed to Payment</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setView("details")}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Payment View */}
          {view === "payment" && orderSummary && (
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="payment" size={24} color={colors.primary} />
                <ThemedText style={commonStyles.sectionTitle}>Make Payment</ThemedText>
              </View>

              {/* Order Summary */}
              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Order Summary</Text>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Company:</Text>
                  <Text style={styles.summaryValue}>{orderSummary.company}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Service:</Text>
                  <Text style={styles.summaryValue}>{orderSummary.service}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Quantity:</Text>
                  <Text style={styles.summaryValue}>{orderSummary.quantity}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Delivery Address:</Text>
                  <Text style={styles.summaryValue}>{orderSummary.address}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Total:</Text>
                  <Text style={styles.summaryValue}>${orderSummary.total}</Text>
                </View>
              </View>

              {/* Payment Method Selection */}
              <Text style={styles.inputLabel}>Select Payment Method</Text>
              
              <View style={styles.paymentMethodContainer}>
                <TouchableOpacity 
                  style={[
                    styles.paymentMethod, 
                    paymentMethod === 'Mobile Money' && styles.paymentMethodSelected
                  ]}
                  onPress={() => setPaymentMethod('Mobile Money')}
                >
                  <MaterialIcons name="smartphone" size={24} color={paymentMethod === 'Mobile Money' ? '#fff' : colors.primary} />
                  <Text style={[
                    styles.paymentMethodText,
                    paymentMethod === 'Mobile Money' && styles.paymentMethodTextSelected
                  ]}>
                    Mobile Money
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.paymentMethod, 
                    paymentMethod === 'Visa' && styles.paymentMethodSelected
                  ]}
                  onPress={() => setPaymentMethod('Visa')}
                >
                  <FontAwesome5 name="cc-visa" size={24} color={paymentMethod === 'Visa' ? '#fff' : colors.primary} />
                  <Text style={[
                    styles.paymentMethodText,
                    paymentMethod === 'Visa' && styles.paymentMethodTextSelected
                  ]}>
                    Visa
                  </Text>
                </TouchableOpacity>
              </View>

              {paymentProcessing ? (
                <ActivityIndicator size="large" style={{ marginTop: 20 }} color={colors.primary} />
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.secondary, marginTop: 20 }]}
                    onPress={handlePayment}
                    disabled={!paymentMethod}
                  >
                    <Text style={styles.buttonText}>Pay ${orderSummary.total}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.textLight, marginTop: 10 }]}
                    onPress={() => setView("order")}
                  >
                    <Text style={styles.buttonText}>← Back to Order</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {locationError && (
            <View style={commonStyles.section}>
              <Text style={styles.errorText}>
                Unable to use maps without location permission.
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </ThemedView>
  );
};

export default ClientScreen;