import { useState, useEffect } from "react"
import {
  View,
  TextInput,
  Alert,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Text
} from "react-native"
import * as Location from "expo-location"
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, FontAwesome5, Feather, Ionicons } from '@expo/vector-icons';

import { databases } from "../../lib/appwrite"
import { ID, Query } from "react-native-appwrite"
import { useUser } from "../../hooks/useUser"
import ThemedText from "../../components/ThemedText"
import ThemedView from "../../components/ThemedView"
import Spacer from "../../components/Spacer"
import ThemedLoader from "../../components/ThemedLoader"

// Import the separated styles
import { colors, gradients, spacing, styles, commonStyles } from "./styles/ProviderScreenStyles";

const DATABASE_ID = "68c97c1700028d1fc92f"
const COLLECTION_ID = "books"
const ORDERS_COLLECTION_ID = "orders"
const COMPLETED_ORDERS_COLLECTION_ID = "completed_orders"

// Main component function
function ProviderScreen() {
  const { user } = useUser()
  const [service, setService] = useState("")
  const [details, setDetails] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [approximatePrice, setApproximatePrice] = useState("")
  const [location, setLocation] = useState("")
  const [myServices, setMyServices] = useState([])
  const [availableOrders, setAvailableOrders] = useState([
    {
      $id: "order1",
      serviceType: "Plumbing Repair",
      description: "Leaky faucet in kitchen needs fixing. The drip is constant and wasting water.",
      location: "123 Main St, Apt 4B, New York, NY 10001",
      budget: "75",
      clientName: "John Smith",
      status: "pending",
      $createdAt: new Date().toISOString(),
      clientLocation: {
        latitude: 40.7128,
        longitude: -74.0060
      }
    },
    {
      $id: "order2",
      serviceType: "Electrical Work",
      description: "Install ceiling fan in living room. Already have the fan, just need installation.",
      location: "456 Oak Ave, Brooklyn, NY 11201",
      budget: "120",
      clientName: "Maria Garcia",
      status: "pending",
      $createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      clientLocation: {
        latitude: 40.6782,
        longitude: -73.9442
      }
    },
    {
      $id: "order3",
      serviceType: "Painting",
      description: "Paint bedroom walls. Room is 12x15 feet. Color already selected.",
      location: "789 Pine Road, Queens, NY 11354",
      budget: "250",
      clientName: "Robert Johnson",
      status: "pending",
      $createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      clientLocation: {
        latitude: 40.7282,
        longitude: -73.7949
      }
    }
  ])
  const [completedOrders, setCompletedOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedService, setSelectedService] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [view, setView] = useState("services") // "services" or "orders"
  const [showMap, setShowMap] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false) // New state to control completed orders visibility

  // Fetch provider's services
  const fetchMyServices = async () => {
    try {
      const res = await databases.listDocuments(DATABASE_ID, COLLECTION_ID, [
        Query.equal("UserId", user.$id),
      ])
      setMyServices(res.documents)
    } catch (err) {
      console.log("Error fetching services:", err)
    }
  }

  // Fetch completed orders
  const fetchCompletedOrders = async () => {
    try {
      const res = await databases.listDocuments(DATABASE_ID, COMPLETED_ORDERS_COLLECTION_ID, [
        Query.equal("providerId", user.$id),
      ])
      setCompletedOrders(res.documents)
    } catch (err) {
      console.log("Error fetching completed orders:", err)
    }
  }

  useEffect(() => {
    fetchMyServices()
    fetchCompletedOrders()
  }, [])

  const handleBecomeProvider = async () => {
    try {
      setLoading(true)
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== "granted") {
        Alert.alert("Permission denied", "Location access is required.")
        setLoading(false)
        return
      }

      const loc = await Location.getCurrentPositionAsync({})
      await databases.createDocument(
        DATABASE_ID,
        COLLECTION_ID,
        ID.unique(),
        {
          UserId: user.$id,
          service,
          details,
          companyName,
          approximatePrice,
          location,
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          isActive: true,
        }
      )

      setService("")
      setDetails("")
      setCompanyName("")
      setApproximatePrice("")
      setLocation("")
      setLoading(false)
      fetchMyServices()
      Alert.alert("Success", "Service created successfully! 🎉")
    } catch (err) {
      console.log("Error creating provider:", err)
      setLoading(false)
      Alert.alert("Error", "Failed to create service. Please try again.")
    }
  }

  const handleJobComplete = async (orderId) => {
    try {
      // Find the order to complete
      const orderToComplete = availableOrders.find(order => order.$id === orderId);
      
      Alert.alert(
        "Confirm Completion",
        `Are you sure you want to mark "${orderToComplete.serviceType}" as completed?`,
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Yes, Complete",
            onPress: async () => {
              // Remove from available orders
              setAvailableOrders(prevOrders => 
                prevOrders.filter(order => order.$id !== orderId)
              );
              
              // Add to completed orders
              const completedOrder = {
                ...orderToComplete,
                status: "completed",
                completedAt: new Date().toISOString(),
                rating: 0
              };
              
              setCompletedOrders(prev => [...prev, completedOrder]);
              
              // In a real app, you would save to the database here
              // await databases.createDocument(
              //   DATABASE_ID,
              //   COMPLETED_ORDERS_COLLECTION_ID,
              //   ID.unique(),
              //   {
              //     providerId: user.$id,
              //     ...completedOrder
              //   }
              // );
              
              Alert.alert(
                "Job Completed!",
                `You've successfully completed the ${orderToComplete.serviceType} job for ${orderToComplete.clientName}.`,
                [{ text: "OK" }]
              );
              
              // Go back to orders view
              setSelectedOrder(null);
              setShowMap(false);
            }
          }
        ]
      );
    } catch (err) {
      console.log("Error completing job:", err);
      Alert.alert("Error", "Failed to mark job as completed. Please try again.");
    }
  };

  if (loading) return <ThemedLoader message="Setting you up as a provider..." />

  // Hardcoded stats for now
  const stats = {
    orders: 23,
    jobsDone: completedOrders.length,
    revenue: 2450,
    reviews: {
      5: 10,
      4: 5,
      3: 4,
      2: 2,
      1: 2,
    },
  }

  const totalReviews = Object.values(stats.reviews).reduce((a, b) => a + b, 0)
  const averageRating = totalReviews > 0 
    ? ((5*stats.reviews[5] + 4*stats.reviews[4] + 3*stats.reviews[3] + 2*stats.reviews[2] + 1*stats.reviews[1]) / totalReviews).toFixed(1)
    : 0;

  const renderReviewRow = (stars, count) => {
    const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0
    return (
      <View style={styles.reviewRow}>
        <Text style={styles.reviewLabel}>{stars} ⭐</Text>
        <View style={styles.reviewBarBackground}>
          <View style={[styles.reviewBarFill, { width: `${percentage}%` }]} />
        </View>
        <Text style={styles.reviewCount}>{count}</Text>
      </View>
    )
  }

  // Order Detail View
  if (selectedOrder) {
    return (
      <ThemedView style={commonStyles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={commonStyles.scrollContent}>
          {/* Header Section */}
          <LinearGradient colors={gradients.primary} style={commonStyles.headerGradient}>
            <View style={styles.headerContent}>
              <Text style={styles.welcomeText}>Order Details</Text>
              <Text style={styles.subWelcomeText}>{selectedOrder.serviceType}</Text>
            </View>
          </LinearGradient>

          <Spacer size={spacing.lg} />

          {/* Order Details */}
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeader}>
              <MaterialIcons name="info" size={24} color={colors.primary} />
              <Text style={commonStyles.sectionTitle}>Order Information</Text>
            </View>
            
            <View style={styles.detailCard}>
              <Text style={styles.detailTitle}>{selectedOrder.serviceType}</Text>
              <Text style={styles.detailDescription}>{selectedOrder.description}</Text>
              
              <View style={styles.detailRow}>
                <MaterialIcons name="person" size={16} color={colors.textLight} />
                <Text style={styles.detailInfo}>Client: {selectedOrder.clientName}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <MaterialIcons name="location-on" size={16} color={colors.textLight} />
                <Text style={styles.detailInfo}>Location: {selectedOrder.location}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <MaterialIcons name="attach-money" size={16} color={colors.textLight} />
                <Text style={styles.detailInfo}>Budget: ${selectedOrder.budget}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <MaterialIcons name="event" size={16} color={colors.textLight} />
                <Text style={styles.detailInfo}>Posted: {new Date(selectedOrder.$createdAt).toLocaleDateString()}</Text>
              </View>
            </View>
          </View>

          <Spacer size={spacing.lg} />

          {/* Map Section */}
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeader}>
              <MaterialIcons name="map" size={24} color={colors.primary} />
              <Text style={commonStyles.sectionTitle}>Client Location</Text>
            </View>
            
            {showMap ? (
              <>
                <View style={styles.mapPlaceholder}>
                  <MaterialIcons name="map" size={48} color={colors.textLight} />
                  <Text style={styles.mapPlaceholderText}>Map would be displayed here</Text>
                  <Text style={styles.mapPlaceholderSubtext}>Showing location for: {selectedOrder.location}</Text>
                  <Text style={styles.mapCoordinates}>
                    Coordinates: {selectedOrder.clientLocation.latitude.toFixed(4)}, {selectedOrder.clientLocation.longitude.toFixed(4)}
                  </Text>
                </View>
                
                <TouchableOpacity style={styles.navigationButton}>
                  <MaterialIcons name="directions" size={20} color="#fff" />
                  <Text style={styles.navigationButtonText}>Open in Maps App</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity 
                style={styles.showMapButton}
                onPress={() => setShowMap(true)}
              >
                <MaterialIcons name="map" size={20} color="#fff" />
                <Text style={styles.showMapButtonText}>Show Map</Text>
              </TouchableOpacity>
            )}
          </View>

          <Spacer size={spacing.lg} />

          {/* Action Buttons */}
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity 
              style={[styles.button, styles.completeButton]} 
              onPress={() => handleJobComplete(selectedOrder.$id)}
            >
              <MaterialIcons name="check-circle" size={20} color="#fff" />
              <Text style={styles.buttonText}>Job Done</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]}
              onPress={() => {
                setSelectedOrder(null);
                setShowMap(false);
              }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#fff" />
              <Text style={styles.buttonText}>Back to Orders</Text>
            </TouchableOpacity>
          </View>

          <Spacer size={spacing.xl} />
        </ScrollView>
      </ThemedView>
    )
  }

  // Service Detail View
  if (selectedService) {
    return (
      <ThemedView style={commonStyles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={commonStyles.scrollContent}>
          {/* Header Section */}
          <LinearGradient colors={gradients.primary} style={commonStyles.headerGradient}>
            <View style={styles.headerContent}>
              <Text style={styles.welcomeText}>{selectedService.service}</Text>
              <Text style={styles.subWelcomeText}>Service Performance Dashboard</Text>
            </View>
          </LinearGradient>

          <Spacer size={spacing.lg} />

          {/* Service Details */}
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeader}>
              <MaterialIcons name="info" size={24} color={colors.primary} />
              <Text style={commonStyles.sectionTitle}>Service Information</Text>
            </View>
            
            <View style={styles.detailCard}>
              <Text style={styles.detailTitle}>{selectedService.service}</Text>
              <Text style={styles.detailDescription}>{selectedService.details}</Text>
              <Text style={styles.detailInfo}>Company: {selectedService.companyName}</Text>
              <Text style={styles.detailInfo}>Approximate Price: ${selectedService.approximatePrice}</Text>
              <Text style={styles.detailInfo}>Location: {selectedService.location}</Text>
              <View style={styles.statusBadge}>
                <MaterialIcons name="check-circle" size={16} color={colors.secondary} />
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
          </View>

          <Spacer size={spacing.lg} />

          {/* Statistics Cards */}
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: '#e0f2fe' }]}>
              <MaterialIcons name="shopping-cart" size={32} color={colors.primary} />
              <Text style={styles.statNumber}>{stats.orders}</Text>
              <Text style={styles.statLabel}>Total Orders</Text>
            </View>
            
            <View style={[styles.statCard, { backgroundColor: '#dcfce7' }]}>
              <MaterialIcons name="work" size={32} color={colors.secondary} />
              <Text style={styles.statNumber}>{stats.jobsDone}</Text>
              <Text style={styles.statLabel}>Jobs Completed</Text>
            </View>
            
            <View style={[styles.statCard, { backgroundColor: '#fef3c7' }]}>
              <MaterialIcons name="attach-money" size={32} color={colors.warning} />
              <Text style={styles.statNumber}>${stats.revenue}</Text>
              <Text style={styles.statLabel}>Revenue</Text>
            </View>
            
            <View style={[styles.statCard, { backgroundColor: '#fee2e2' }]}>
              <MaterialIcons name="star" size={32} color={colors.error} />
              <Text style={styles.statNumber}>{averageRating}</Text>
              <Text style={styles.statLabel}>Avg Rating</Text>
            </View>
          </View>

          <Spacer size={spacing.lg} />

          {/* Reviews Section */}
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeader}>
              <MaterialIcons name="star" size={24} color={colors.primary} />
              <Text style={commonStyles.sectionTitle}>Reviews Summary</Text>
            </View>

            <View style={styles.ratingOverview}>
              <Text style={styles.ratingNumber}>{averageRating}</Text>
              <Text style={styles.ratingStars}>⭐⭐⭐⭐⭐</Text>
              <Text style={styles.ratingCount}>{totalReviews} reviews</Text>
            </View>

            {renderReviewRow(5, stats.reviews[5])}
            {renderReviewRow(4, stats.reviews[4])}
            {renderReviewRow(3, stats.reviews[3])}
            {renderReviewRow(2, stats.reviews[2])}
            {renderReviewRow(1, stats.reviews[1])}
          </View>

          <Spacer size={spacing.lg} />

          {/* Back Button */}
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => setSelectedService(null)}
          >
            <MaterialIcons name="arrow-back" size={20} color="#fff" />
            <Text style={styles.backButtonText}>Back to My Services</Text>
          </TouchableOpacity>

          <Spacer size={spacing.xl} />
        </ScrollView>
      </ThemedView>
    )
  }

  return (
    <ThemedView style={commonStyles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={commonStyles.scrollContent}>
        {/* Header Section */}
        <LinearGradient colors={gradients.primary} style={commonStyles.headerGradient}>
          <View style={styles.headerContent}>
            <Text style={styles.welcomeText}>Become a Provider</Text>
            <Text style={styles.subWelcomeText}>Offer your services to clients</Text>
          </View>
        </LinearGradient>

        <Spacer size={spacing.lg} />

        {/* View Toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity 
            style={[styles.toggleButton, view === "services" && styles.toggleButtonActive]}
            onPress={() => setView("services")}
          >
            <Text style={[styles.toggleButtonText, view === "services" && styles.toggleButtonTextActive]}>
              My Services
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleButton, view === "orders" && styles.toggleButtonActive]}
            onPress={() => setView("orders")}
          >
            <Text style={[styles.toggleButtonText, view === "orders" && styles.toggleButtonTextActive]}>
              Available Orders
            </Text>
          </TouchableOpacity>
        </View>

        <Spacer size={spacing.lg} />

        {view === "services" ? (
          <>
            {/* Service Creation Form */}
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="add-business" size={24} color={colors.primary} />
                <Text style={commonStyles.sectionTitle}>Create New Service</Text>
              </View>

              <TextInput
                placeholder="Service Name"
                placeholderTextColor={colors.textLight}
                value={service}
                onChangeText={setService}
                style={styles.input}
              />
              
              <TextInput
                placeholder="Company Name"
                placeholderTextColor={colors.textLight}
                value={companyName}
                onChangeText={setCompanyName}
                style={styles.input}
              />
              
              <TextInput
                placeholder="Approximate Price ($)"
                placeholderTextColor={colors.textLight}
                value={approximatePrice}
                onChangeText={setApproximatePrice}
                keyboardType="numeric"
                style={styles.input}
              />
              
              <TextInput
                placeholder="Location"
                placeholderTextColor={colors.textLight}
                value={location}
                onChangeText={setLocation}
                style={styles.input}
              />
              
              <TextInput
                placeholder="Service Description"
                placeholderTextColor={colors.textLight}
                value={details}
                onChangeText={setDetails}
                style={[styles.input, styles.textArea]}
                multiline
                numberOfLines={3}
              />

              <TouchableOpacity 
                style={[styles.button, (!service || !details || !companyName || !approximatePrice || !location) && styles.buttonDisabled]} 
                onPress={handleBecomeProvider}
                disabled={!service || !details || !companyName || !approximatePrice || !location}
              >
                <MaterialIcons name="check-circle" size={20} color="#fff" />
                <Text style={styles.buttonText}>Create Service</Text>
              </TouchableOpacity>
            </View>

            <Spacer size={spacing.lg} />

            {/* My Services List */}
            <View style={commonStyles.section}>
              <View style={commonStyles.sectionHeader}>
                <MaterialIcons name="list" size={24} color={colors.primary} />
                <Text style={commonStyles.sectionTitle}>My Services</Text>
              </View>

              {myServices.length === 0 ? (
                <View style={styles.emptyState}>
                  <MaterialIcons name="miscellaneous-services" size={48} color={colors.textLight} />
                  <Text style={styles.emptyStateText}>No services yet</Text>
                  <Text style={styles.emptyStateSubtext}>Create your first service to get started</Text>
                </View>
              ) : (
                <FlatList
                  data={myServices}
                  keyExtractor={(item) => item.$id}
                  scrollEnabled={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.serviceCard}
                      onPress={() => setSelectedService(item)}
                    >
                      <View style={styles.serviceHeader}>
                        <View style={styles.serviceIcon}>
                          <FontAwesome5 name="user-tie" size={20} color={colors.primary} />
                        </View>
                        <View style={styles.serviceInfo}>
                          <Text style={styles.serviceTitle}>{item.service}</Text>
                          <Text style={styles.serviceDetails} numberOfLines={2}>
                            {item.details}
                          </Text>
                          <Text style={styles.serviceCompany}>{item.companyName}</Text>
                          <Text style={styles.servicePrice}>Approx. ${item.approximatePrice}</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.textLight} />
                      </View>
                      <View style={styles.serviceStats}>
                        <Text style={styles.serviceStat}>23 orders • 4.2⭐</Text>
                      </View>
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>

            {/* Completed Orders Toggle */}
            <View style={commonStyles.section}>
              <TouchableOpacity 
                style={styles.toggleCompletedButton}
                onPress={() => setShowCompleted(!showCompleted)}
              >
                <Text style={styles.toggleCompletedButtonText}>
                  {showCompleted ? 'Hide Completed Orders' : 'Show Completed Orders'}
                </Text>
                <MaterialIcons 
                  name={showCompleted ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                  size={24} 
                  color={colors.primary} 
                />
              </TouchableOpacity>

              {showCompleted && (
                <>
                  <View style={commonStyles.sectionHeader}>
                    <MaterialIcons name="done-all" size={24} color={colors.primary} />
                    <Text style={commonStyles.sectionTitle}>Completed Orders</Text>
                  </View>

                  {completedOrders.length === 0 ? (
                    <View style={styles.emptyState}>
                      <MaterialIcons name="assignment-turned-in" size={48} color={colors.textLight} />
                      <Text style={styles.emptyStateText}>No completed orders yet</Text>
                      <Text style={styles.emptyStateSubtext}>Complete your first order to see it here</Text>
                    </View>
                  ) : (
                    <FlatList
                      data={completedOrders}
                      keyExtractor={(item) => item.$id}
                      scrollEnabled={false}
                      renderItem={({ item }) => (
                        <View style={styles.completedOrderCard}>
                          <View style={styles.orderHeader}>
                            <View style={[styles.orderIcon, { backgroundColor: '#dcfce7' }]}>
                              <MaterialIcons name="done" size={20} color={colors.secondary} />
                            </View>
                            <View style={styles.orderInfo}>
                              <Text style={styles.orderTitle}>{item.serviceType}</Text>
                              <Text style={styles.orderDetails} numberOfLines={2}>
                                {item.description}
                              </Text>
                              <Text style={styles.orderLocation}>
                                <MaterialIcons name="location-on" size={14} color={colors.textLight} />
                                {item.location}
                              </Text>
                              <Text style={styles.orderClient}>
                                <MaterialIcons name="person" size={14} color={colors.textLight} />
                                Client: {item.clientName}
                              </Text>
                              <Text style={styles.orderDate}>
                                <MaterialIcons name="event" size={14} color={colors.textLight} />
                                Completed: {new Date(item.completedAt || item.$createdAt).toLocaleDateString()}
                              </Text>
                              <View style={styles.ratingContainer}>
                                <MaterialIcons name="star" size={16} color={colors.warning} />
                                <Text style={styles.ratingText}>
                                  {item.rating > 0 ? `${item.rating}/5` : 'Not rated yet'}
                                </Text>
                              </View>
                            </View>
                          </View>
                        </View>
                      )}
                    />
                  )}
                </>
              )}
            </View>
          </>
        ) : (
          /* Available Orders View */
          <View style={commonStyles.section}>
            <View style={commonStyles.sectionHeader}>
              <MaterialIcons name="list-alt" size={24} color={colors.primary} />
              <Text style={commonStyles.sectionTitle}>Available Orders</Text>
            </View>

            {availableOrders.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="assignment" size={48} color={colors.textLight} />
                <Text style={styles.emptyStateText}>No available orders</Text>
                <Text style={styles.emptyStateSubtext}>Check back later for new orders</Text>
              </View>
            ) : (
              <FlatList
                data={availableOrders}
                keyExtractor={(item) => item.$id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.orderCard}
                    onPress={() => setSelectedOrder(item)}
                  >
                    <View style={styles.orderHeader}>
                      <View style={styles.orderIcon}>
                        <MaterialIcons name="assignment" size={20} color={colors.primary} />
                      </View>
                      <View style={styles.orderInfo}>
                        <Text style={styles.orderTitle}>{item.serviceType}</Text>
                        <Text style={styles.orderDetails} numberOfLines={2}>
                          {item.description}
                        </Text>
                        <Text style={styles.orderLocation}>
                          <MaterialIcons name="location-on" size={14} color={colors.textLight} />
                          {item.location}
                        </Text>
                        <Text style={styles.orderBudget}>
                          <MaterialIcons name="attach-money" size={14} color={colors.primary} />
                          Budget: ${item.budget}
                        </Text>
                        <Text style={styles.orderClient}>
                          <MaterialIcons name="person" size={14} color={colors.textLight} />
                          Client: {item.clientName}
                        </Text>
                        <Text style={styles.orderDate}>
                          <MaterialIcons name="event" size={14} color={colors.textLight} />
                          Posted: {new Date(item.$createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        )}

        <Spacer size={spacing.xl} />
      </ScrollView>
    </ThemedView>
  )
}

export default ProviderScreen;