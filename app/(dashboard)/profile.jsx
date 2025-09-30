import { useState } from "react"
import { View, Text, ScrollView, TouchableOpacity, FlatList, Alert, Modal } from "react-native"
import { useUser } from "../../hooks/useUser"
import Spacer from "../../components/Spacer"
import ThemedText from "../../components/ThemedText"
import ThemedView from "../../components/ThemedView"
import ThemedButton from "../../components/ThemedButton"
import { LinearGradient } from 'expo-linear-gradient'
import { MaterialIcons, FontAwesome5, Feather, Ionicons } from '@expo/vector-icons'
import { styles } from "./styles/ProfileStyle"

const Profile = () => {
  const { logout, user } = useUser()
  const [view, setView] = useState("profile") // "profile" or "history"
  const [selectedService, setSelectedService] = useState(null)
  const [rating, setRating] = useState(0)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [approvalModalVisible, setApprovalModalVisible] = useState(false)
  const [approvalStatus, setApprovalStatus] = useState(null) // "approved" or "rejected"

  // Sample service history data (in a real app, this would come from a database)
  const [serviceHistory, setServiceHistory] = useState([
    {
      id: "1",
      serviceName: "Music Entertainment",
      provider: "DJ Services Inc",
      date: "2023-10-15",
      price: "$200",
      rating: 0, // 0 means not rated yet
      approved: null, // null = pending, true = approved, false = rejected
    },
    {
      id: "2",
      serviceName: "Photography",
      provider: "Photo Masters",
      date: "2023-10-10",
      price: "$150",
      rating: 5, // Already rated
      approved: true,
    },
    {
      id: "3",
      serviceName: "Food & Catering",
      provider: "Tasty Catering",
      date: "2023-10-05",
      price: "$300",
      rating: 0,
      approved: false,
    },
    {
      id: "4",
      serviceName: "Event Planning",
      provider: "Perfect Events",
      date: "2023-09-28",
      price: "$400",
      rating: 4,
      approved: true,
    },
    {
      id: "5",
      serviceName: "Music Entertainment", // Same service used again
      provider: "DJ Services Inc",
      date: "2023-09-20",
      price: "$180",
      rating: 0,
      approved: null,
    },
  ])

  // Hardcoded for now (later: fetch from transactions)
  const totalPayments = 100
  const successfulPayments = 42
  const unsuccessfulPayments = 5
  const completionPercentage = (successfulPayments / totalPayments) * 100

  const handleReview = (service) => {
    // Check if this service has already been rated
    if (service.rating > 0) {
      Alert.alert(
        "Already Reviewed",
        "You have already reviewed this service. You can only review a service once.",
        [{ text: "OK" }]
      )
      return
    }
    
    setSelectedService(service)
    setRating(0)
    setReviewModalVisible(true)
  }

  const handleApproval = (service) => {
    setSelectedService(service)
    setApprovalStatus(null)
    setApprovalModalVisible(true)
  }

  const submitReview = () => {
    if (rating === 0) {
      Alert.alert("Rating Required", "Please select a star rating before submitting.")
      return
    }

    // Update the service rating in the history
    setServiceHistory(prevHistory => 
      prevHistory.map(item => 
        item.id === selectedService.id ? { ...item, rating } : item
      )
    )

    setReviewModalVisible(false)
    Alert.alert("Thank You!", "Your review has been submitted successfully.")
  }

  const submitApproval = () => {
    if (approvalStatus === null) {
      Alert.alert("Selection Required", "Please select whether the service was completed or not.")
      return
    }

    // Update the service approval status in the history
    setServiceHistory(prevHistory => 
      prevHistory.map(item => 
        item.id === selectedService.id ? { ...item, approved: approvalStatus } : item
      )
    )

    setApprovalModalVisible(false)
    Alert.alert(
      "Status Updated", 
      approvalStatus 
        ? "Service marked as completed successfully!" 
        : "Service marked as not completed."
    )
  }

  const getApprovalStatusText = (approved) => {
    if (approved === null) return "Pending Approval"
    if (approved === true) return "Approved ✓"
    if (approved === false) return "Rejected ✗"
  }

  const getApprovalStatusColor = (approved) => {
    if (approved === null) return "#666"
    if (approved === true) return "#4caf50"
    if (approved === false) return "#f44336"
  }

  const renderServiceItem = ({ item }) => (
    <View style={styles.historyItem}>
      <View style={styles.historyContent}>
        <Text style={styles.historyService}>{item.serviceName}</Text>
        <Text style={styles.historyProvider}>by {item.provider}</Text>
        <View style={styles.historyDetails}>
          <Text style={styles.historyDate}>{item.date}</Text>
          <Text style={styles.historyPrice}>{item.price}</Text>
        </View>
        <Text style={[styles.approvalStatus, { color: getApprovalStatusColor(item.approved) }]}>
          {getApprovalStatusText(item.approved)}
        </Text>
      </View>
      
      <View style={styles.historyActions}>
        {/* Approval Button - only show if not already approved/rejected */}
        {item.approved === null && (
          <TouchableOpacity 
            style={styles.approvalButton}
            onPress={() => handleApproval(item)}
          >
            <MaterialIcons name="check-circle" size={16} color="#667eea" />
            <Text style={styles.approvalText}>Approve</Text>
          </TouchableOpacity>
        )}
        
        {/* Review Button - only show if service is approved */}
        {item.approved === true && (
          <TouchableOpacity 
            style={[
              styles.reviewButton,
              item.rating > 0 && styles.reviewedButton
            ]}
            onPress={() => handleReview(item)}
            disabled={item.rating > 0}
          >
            {item.rating > 0 ? (
              <View style={styles.ratedContainer}>
                <Ionicons name="star" size={16} color="gold" />
                <Text style={styles.ratedText}>{item.rating}/5</Text>
              </View>
            ) : (
              <>
                <Ionicons name="star-outline" size={16} color="#667eea" />
                <Text style={styles.reviewText}>Review</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  )

  if (view === "history") {
    return (
      <ThemedView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Header Section with Back Button */}
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.headerContent}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => setView("profile")}
              >
                <Ionicons name="arrow-back" size={24} color="#fff" />
                <Text style={styles.backText}>Back to Profile</Text>
              </TouchableOpacity>
              
              <ThemedText title={true} style={styles.welcomeText}>
                Service History
              </ThemedText>
              <ThemedText style={styles.subWelcomeText}>
                Your past service bookings and approvals
              </ThemedText>
            </View>
          </LinearGradient>

          <Spacer size={20} />

          {/* Service History List */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="history" size={24} color="#667eea" />
              <ThemedText style={styles.sectionTitle}>Your Bookings</ThemedText>
            </View>

            {serviceHistory.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="event-busy" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No service history yet</Text>
                <Text style={styles.emptyStateSubtext}>Book services to see them here</Text>
              </View>
            ) : (
              <FlatList
                data={serviceHistory}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={renderServiceItem}
              />
            )}
          </View>

          <Spacer size={30} />
        </ScrollView>

        {/* Review Modal */}
        <Modal
          visible={reviewModalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setReviewModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Rate Your Experience</Text>
              <Text style={styles.modalSubtitle}>{selectedService?.serviceName}</Text>
              <Text style={styles.modalProvider}>by {selectedService?.provider}</Text>
              
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setRating(star)}>
                    <Ionicons
                      name={rating >= star ? "star" : "star-outline"}
                      size={32}
                      color={rating >= star ? "gold" : "#ccc"}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              
              <Text style={styles.ratingText}>
                {rating > 0 ? `You rated: ${rating} star${rating > 1 ? 's' : ''}` : "Tap to rate"}
              </Text>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setReviewModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={submitReview}
                  disabled={rating === 0}
                >
                  <Text style={styles.submitButtonText}>Submit Review</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Approval Modal */}
        <Modal
          visible={approvalModalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setApprovalModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Service Completion</Text>
              <Text style={styles.modalSubtitle}>{selectedService?.serviceName}</Text>
              <Text style={styles.modalProvider}>by {selectedService?.provider}</Text>
              
              <Text style={styles.modalQuestion}>
                Was this service completed successfully?
              </Text>
              
              <View style={styles.approvalButtons}>
                <TouchableOpacity 
                  style={[
                    styles.approvalOption,
                    approvalStatus === true && styles.approvalOptionSelected
                  ]}
                  onPress={() => setApprovalStatus(true)}
                >
                  <Ionicons 
                    name="checkmark-circle" 
                    size={24} 
                    color={approvalStatus === true ? "#4caf50" : "#ccc"} 
                  />
                  <Text style={styles.approvalOptionText}>Yes, Completed</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.approvalOption,
                    approvalStatus === false && styles.approvalOptionSelected
                  ]}
                  onPress={() => setApprovalStatus(false)}
                >
                  <Ionicons 
                    name="close-circle" 
                    size={24} 
                    color={approvalStatus === false ? "#f44336" : "#ccc"} 
                  />
                  <Text style={styles.approvalOptionText}>No, Not Completed</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setApprovalModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={submitApproval}
                  disabled={approvalStatus === null}
                >
                  <Text style={styles.submitButtonText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ThemedView>
    )
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header Section with Gradient */}
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.headerContent}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.email?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <ThemedText title={true} style={styles.welcomeText}>
              Welcome back, {user.email?.split('@')[0]}
            </ThemedText>
            <ThemedText style={styles.subWelcomeText}>
              Ready to discover amazing services? 🎉
            </ThemedText>
          </View>
        </LinearGradient>

        <Spacer size={20} />

        {/* Services Overview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="category" size={24} color="#667eea" />
            <ThemedText style={styles.sectionTitle}>Available Services</ThemedText>
          </View>
          <View style={styles.servicesGrid}>
            <View style={styles.serviceItem}>
              <MaterialIcons name="music-note" size={28} color="#667eea" />
              <Text style={styles.serviceText}>Music Entertainment</Text>
            </View>
            <View style={styles.serviceItem}>
              <MaterialIcons name="camera-alt" size={28} color="#667eea" />
              <Text style={styles.serviceText}>Photography</Text>
            </View>
            <View style={styles.serviceItem}>
              <FontAwesome5 name="utensils" size={24} color="#667eea" />
              <Text style={styles.serviceText}>Food & Catering</Text>
            </View>
            <View style={styles.serviceItem}>
              <MaterialIcons name="event" size={28} color="#667eea" />
              <Text style={styles.serviceText}>Event Planning</Text>
            </View>
          </View>
        </View>

        <Spacer size={20} />

        {/* Payment Progress */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="payment" size={24} color="#667eea" />
            <ThemedText style={styles.sectionTitle}>Payment Summary</ThemedText>
          </View>
          
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Completion Progress</Text>
              <Text style={styles.percentageText}>{completionPercentage.toFixed(0)}%</Text>
            </View>
            
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${completionPercentage}%` }
                ]} 
              />
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <View style={[styles.statIcon, styles.successIcon]}>
                  <Feather name="check-circle" size={16} color="#fff" />
                </View>
                <View>
                  <Text style={styles.statNumber}>{successfulPayments}</Text>
                  <Text style={styles.statLabel}>Successful</Text>
                </View>
              </View>

              <View style={styles.statItem}>
                <View style={[styles.statIcon, styles.errorIcon]}>
                  <Feather name="x-circle" size={16} color="#fff" />
                </View>
                <View>
                  <Text style={styles.statNumber}>{unsuccessfulPayments}</Text>
                  <Text style={styles.statLabel}>Unsuccessful</Text>
                </View>
              </View>

              <View style={styles.statItem}>
                <View style={[styles.statIcon, styles.totalIcon]}>
                  <Feather name="bar-chart" size={16} color="#fff" />
                </View>
                <View>
                  <Text style={styles.statNumber}>{totalPayments}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <Spacer size={30} />

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="flash-on" size={24} color="#667eea" />
            <ThemedText style={styles.sectionTitle}>Quick Actions</ThemedText>
          </View>
          <View style={styles.actionsRow}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => setView("history")}
            >
              <MaterialIcons name="history" size={24} color="#667eea" />
              <Text style={styles.actionText}>History</Text>
            </TouchableOpacity>
            <View style={styles.actionButton}>
              <MaterialIcons name="settings" size={24} color="#667eea" />
              <Text style={styles.actionText}>Settings</Text>
            </View>
            <View style={styles.actionButton}>
              <MaterialIcons name="help" size={24} color="#667eea" />
              <Text style={styles.actionText}>Help</Text>
            </View>
          </View>
        </View>

        <Spacer size={30} />

        {/* Logout Button */}
        <ThemedButton 
          onPress={logout} 
          style={styles.logoutButton}
        >
          <MaterialIcons name="logout" size={20} color="#fff" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </ThemedButton>

        <Spacer size={20} />
      </ScrollView>
    </ThemedView>
  )
}

export default Profile